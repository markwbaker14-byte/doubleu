import { env, runInDurableObject, SELF } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { STALE_MS } from "../../worker/types";

/**
 * Helper to open a WS + install an early-buffering message listener.
 * Same pattern as room-broadcast.test.ts — necessary because
 * @cloudflare/vitest-pool-workers@0.16.x can lose frames between
 * accept() and a late-attached listener.
 */
async function openSocket(): Promise<WebSocket> {
  const res = await SELF.fetch("http://example.com/ws?room=quiet", {
    headers: { Upgrade: "websocket" },
  });
  expect(res.status).toBe(101);
  const ws = res.webSocket!;
  const queue: MessageEvent[] = [];
  const waiters: Array<(e: MessageEvent) => void> = [];
  ws.addEventListener("message", (e) => {
    if (waiters.length) waiters.shift()!(e);
    else queue.push(e);
  });
  (ws as any).__queue = queue;
  (ws as any).__waiters = waiters;
  ws.accept();
  return ws;
}

function nextMessage<T>(ws: WebSocket): Promise<T> {
  const queue = (ws as any).__queue as MessageEvent[] | undefined;
  const waiters = (ws as any).__waiters as Array<(e: MessageEvent) => void> | undefined;
  return new Promise((r) => {
    const handle = (e: MessageEvent) => r(JSON.parse(e.data as string));
    if (queue && queue.length) handle(queue.shift()!);
    else if (waiters) waiters.push(handle);
    else ws.addEventListener("message", handle, { once: true });
  });
}

async function flush(): Promise<void> {
  await SELF.fetch("http://example.com/health");
}

describe("QuietRoom stale cleanup", () => {
  it("evicts an occupant whose lastSeenAt is older than STALE_MS, closes their socket, and broadcasts to peers", async () => {
    const stale = await openSocket();
    const fresh = await openSocket();
    await flush();

    // Drain the initial 'occupants' broadcasts each one received on join.
    await nextMessage(stale);
    await nextMessage(fresh);

    // Set up a close-event promise on the stale socket BEFORE firing the alarm.
    const closePromise = new Promise<{ code: number; reason: string }>((r) => {
      stale.addEventListener("close", (e) => r({ code: e.code, reason: e.reason }));
    });

    // White-box: directly age the stale occupant and run alarm().
    const id = env.QUIET_ROOM.idFromName("the-quiet-room");
    await runInDurableObject(env.QUIET_ROOM.get(id), async (stub: any) => {
      // Find the stale connection (first of two) and age it.
      const entries = Array.from(stub.connections.entries()) as Array<[string, any]>;
      expect(entries.length).toBe(2);
      // We don't know which connection maps to which client socket — age the FIRST
      // one (insertion order = join order). Either one is fine for testing the close
      // event because both client sockets are equally valid receivers of a close from
      // the server side. To keep test deterministic against ordering, age BOTH; one
      // will match `stale`, the other will match `fresh`. But then we'd evict both.
      // Better: age only the first AND verify connections.size went 2 -> 1.
      const [, firstEntry] = entries[0];
      firstEntry.occupant.lastSeenAt = Date.now() - (STALE_MS + 10_000);
      await stub.alarm();
      expect(stub.connections.size).toBe(1);
    });

    // One of the two client sockets should receive a close event with code 1000
    // and reason "stale". (We don't know which one was aged from the test's
    // perspective; whichever fires close first wins.)
    const closeRace = Promise.race([
      closePromise,
      new Promise<{ code: number; reason: string }>((r) =>
        fresh.addEventListener("close", (e) => r({ code: e.code, reason: e.reason }))
      ),
    ]);
    const closed = await Promise.race([
      closeRace,
      new Promise<never>((_, rej) => setTimeout(() => rej(new Error("close timeout")), 5_000)),
    ]);
    expect(closed.code).toBe(1000);
    expect(closed.reason).toMatch(/stale/i);

    // The remaining peer (whichever did NOT receive the close) should have seen
    // a broadcast with list.length === 1 (just itself).
    // Both sockets have queues attached; check both.
    const staleQueue = (stale as any).__queue as MessageEvent[];
    const freshQueue = (fresh as any).__queue as MessageEvent[];
    const broadcastReceiver = freshQueue.length > 0 ? fresh : stale;
    const msg = await nextMessage<{ type: string; list: unknown[] }>(broadcastReceiver);
    expect(msg.type).toBe("occupants");
    expect(msg.list.length).toBe(1);

    // Cleanup (closing an already-closed socket is a no-op).
    try { stale.close(); } catch { /* */ }
    try { fresh.close(); } catch { /* */ }
  });
});
