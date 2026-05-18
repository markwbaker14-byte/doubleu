import { SELF } from "cloudflare:test";
import { describe, expect, it } from "vitest";

async function openSocket(): Promise<WebSocket> {
  const res = await SELF.fetch("http://example.com/ws?room=quiet", {
    headers: { Upgrade: "websocket" },
  });
  const ws = res.webSocket!;
  ws.accept();
  return ws;
}

function nextMessage<T>(ws: WebSocket): Promise<T> {
  return new Promise((r) => {
    const handler = (e: MessageEvent) => {
      ws.removeEventListener("message", handler);
      r(JSON.parse(e.data as string));
    };
    ws.addEventListener("message", handler);
  });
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
    await nextMessage(b);

    a.send(JSON.stringify({ type: "mic", open: true }));
    const msg = await nextMessage<{ list: Array<{ displayName: string; micOpen: boolean }> }>(b);
    const aOcc = msg.list.find((o) => o.displayName === "A");
    expect(aOcc!.micOpen).toBe(true);

    a.close(); b.close();
  });
});
