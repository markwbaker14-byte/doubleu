import { SELF } from "cloudflare:test";
import { describe, expect, it } from "vitest";

async function openSocket(): Promise<WebSocket> {
  const res = await SELF.fetch("http://example.com/ws?room=quiet", {
    headers: { Upgrade: "websocket" },
  });
  const ws = res.webSocket!;
  // Install a buffering listener BEFORE accept() so server→client frames that
  // arrive between accept and the first nextMessage() call are not lost.
  // vitest-pool-workers does not queue undelivered message events for late
  // listeners, so we queue them ourselves.
  const queue: MessageEvent[] = [];
  const waiters: Array<(e: MessageEvent) => void> = [];
  ws.addEventListener("message", (e: MessageEvent) => {
    const w = waiters.shift();
    if (w) w(e); else queue.push(e);
  });
  (ws as any).__queue = queue;
  (ws as any).__waiters = waiters;
  ws.accept();
  return ws;
}

function nextMessage<T>(ws: WebSocket): Promise<T> {
  // Reads from the buffered queue installed by openSocket(). Falls back to a
  // live listener if the queue is empty.
  const q = (ws as any).__queue as MessageEvent[] | undefined;
  const waiters = (ws as any).__waiters as Array<(e: MessageEvent) => void> | undefined;
  if (q && waiters) {
    if (q.length > 0) {
      const e = q.shift()!;
      return Promise.resolve(JSON.parse(e.data as string) as T);
    }
    return new Promise<T>((r) => {
      waiters.push((e) => r(JSON.parse(e.data as string) as T));
    });
  }
  return new Promise((r) => {
    const handler = (e: MessageEvent) => {
      ws.removeEventListener("message", handler);
      r(JSON.parse(e.data as string));
    };
    ws.addEventListener("message", handler);
  });
}

/**
 * Workaround for @cloudflare/vitest-pool-workers@0.16.x: client→server WS frames
 * are not delivered to the DO's message listener until another isolate-yielding
 * event happens. A trivial SELF.fetch suffices as the yield trigger.
 * Production WS delivery is not affected — this is a test-pool limitation.
 */
async function flush(): Promise<void> {
  await SELF.fetch("http://example.com/health");
}

describe("QuietRoom message handling", () => {
  it("broadcasts updated occupants when a client sends 'ready' with profile", async () => {
    const a = await openSocket();
    const b = await openSocket();

    // Drain initial 'occupants' messages.
    await nextMessage(a);
    await nextMessage(b);

    a.send(JSON.stringify({
      type: "ready",
      anonId: "abc", displayName: "Mark",
      rawTask: "thesis", refinedTask: "Open the doc",
    }));
    await flush();

    const msgB = await nextMessage<{ type: string; list: Array<{ displayName: string; refinedTask: string }> }>(b);
    expect(msgB.type).toBe("occupants");
    const mark = msgB.list.find((o) => o.displayName === "Mark");
    expect(mark).toBeDefined();
    expect(mark!.refinedTask).toBe("Open the doc");

    a.close();
    b.close();
  });

  it("flips micOpen on 'mic' message and rebroadcasts", async () => {
    const a = await openSocket();
    const b = await openSocket();
    await nextMessage(a); await nextMessage(b);

    a.send(JSON.stringify({
      type: "ready", anonId: "x", displayName: "A",
      rawTask: "t", refinedTask: "t",
    }));
    await flush();
    await nextMessage(b);

    a.send(JSON.stringify({ type: "mic", open: true }));
    await flush();
    const msg = await nextMessage<{ list: Array<{ displayName: string; micOpen: boolean }> }>(b);
    const aOcc = msg.list.find((o) => o.displayName === "A");
    expect(aOcc!.micOpen).toBe(true);

    a.close(); b.close();
  });
});
