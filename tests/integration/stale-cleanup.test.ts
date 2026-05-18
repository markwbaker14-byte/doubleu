import { env, runInDurableObject, SELF } from "cloudflare:test";
import { describe, expect, it } from "vitest";

describe("QuietRoom stale cleanup", () => {
  it("evicts an occupant whose lastSeenAt is older than 90s", async () => {
    const res = await SELF.fetch("http://example.com/ws?room=quiet", {
      headers: { Upgrade: "websocket" },
    });
    const ws = res.webSocket!;
    ws.accept();

    // Flush so the DO actually processes the join + populates connections
    await SELF.fetch("http://example.com/health");

    const id = env.QUIET_ROOM.idFromName("the-quiet-room");
    await runInDurableObject(env.QUIET_ROOM.get(id), async (stub: any) => {
      const conn = stub.connections.values().next().value;
      expect(conn).toBeDefined();
      conn.occupant.lastSeenAt = Date.now() - 100_000; // 100s ago (> STALE_MS 90s)
      await stub.alarm();
      expect(stub.connections.size).toBe(0);
    });

    ws.close();
  });
});
