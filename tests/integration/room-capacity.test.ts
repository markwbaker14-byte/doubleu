import { SELF } from "cloudflare:test";
import { describe, expect, it } from "vitest";

async function openSocket(): Promise<WebSocket> {
  const res = await SELF.fetch("http://example.com/ws?room=quiet", {
    headers: { Upgrade: "websocket" },
  });
  expect(res.status).toBe(101);
  const ws = res.webSocket!;
  ws.accept();
  return ws;
}

describe("QuietRoom capacity", () => {
  it("accepts 6 sockets then rejects the 7th with 1013", async () => {
    const sockets: WebSocket[] = [];
    for (let i = 0; i < 6; i++) sockets.push(await openSocket());

    const res7 = await SELF.fetch("http://example.com/ws?room=quiet", {
      headers: { Upgrade: "websocket" },
    });
    expect(res7.status).toBe(101);  // WS rejection uses 101 + close frame (RFC 6455 §7.4), not 4xx
    const ws7 = res7.webSocket!;
    ws7.accept();
    const closed = await new Promise<{ code: number; reason: string }>((r) => {
      ws7.addEventListener("close", (e) => r({ code: e.code, reason: e.reason }));
    });
    expect(closed.code).toBe(1013);
    expect(closed.reason).toMatch(/full/i);

    for (const s of sockets) s.close();
  });
});
