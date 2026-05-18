import { env, SELF } from "cloudflare:test";
import { describe, expect, it, beforeEach } from "vitest";

describe("spend cap", () => {
  beforeEach(async () => {
    // Clear KV between tests
    const keys = await env.SPEND_CAP.list();
    for (const k of keys.keys) await env.SPEND_CAP.delete(k.name);
  });

  it("returns fallback once daily cap is hit", async () => {
    const today = new Date().toISOString().slice(0, 10);
    await env.SPEND_CAP.put(`day:${today}`, "5000");

    const res = await SELF.fetch("http://example.com/api/refine-task", {
      method: "POST",
      headers: { "x-anon-id": "abc" },
      body: JSON.stringify({ rawTask: "fix that bug" }),
    });
    const body = await res.json() as { refinedTask: string };
    expect(body.refinedTask).toBe("fix that bug"); // fallback to raw
  });

  it("returns fallback once anonId hits 20 sessions/day", async () => {
    const today = new Date().toISOString().slice(0, 10);
    await env.SPEND_CAP.put(`anon:${today}:greedy`, "20");

    const res = await SELF.fetch("http://example.com/api/refine-task", {
      method: "POST",
      headers: { "x-anon-id": "greedy" },
      body: JSON.stringify({ rawTask: "another one" }),
    });
    const body = await res.json() as { refinedTask: string };
    expect(body.refinedTask).toBe("another one");
  });

  it("header-less requests still hit per-anon cap (no bypass)", async () => {
    const today = new Date().toISOString().slice(0, 10);
    // Pre-seed the _noid bucket to the limit
    await env.SPEND_CAP.put(`anon:${today}:_noid`, "20");

    const res = await SELF.fetch("http://example.com/api/refine-task", {
      method: "POST",
      // NO x-anon-id header
      body: JSON.stringify({ rawTask: "anonymous attempt" }),
    });
    const body = await res.json() as { refinedTask: string };
    expect(body.refinedTask).toBe("anonymous attempt"); // fallback to raw
  });
});
