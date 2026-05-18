import { SELF } from "cloudflare:test";
import { describe, expect, it } from "vitest";

// fetchMock unavailable in vitest-pool-workers 0.16.6 — Claude-branch coverage
// lives in tests/unit/recap.test.ts. These tests exercise routing + input
// validation only (no outbound HTTP).

describe("POST /api/recap (routing + input validation)", () => {
  it("returns fallback recap on malformed JSON", async () => {
    const res = await SELF.fetch("http://example.com/api/recap", {
      method: "POST",
      body: "not-json",
    });
    expect(res.status).toBe(200);
    const body = await res.json() as { recap: string };
    expect(body.recap).toMatch(/0 minutes/); // formatRecapFallback(0)
  });

  it("rejects GET with 404", async () => {
    const res = await SELF.fetch("http://example.com/api/recap", { method: "GET" });
    expect(res.status).toBe(404);
  });

  it("computes minutes correctly from durationSeconds", async () => {
    // No claude fake possible here without fetchMock, so this test relies on
    // the production callClaude PATH which will throw (no real key) -> fallback
    // -> formatRecapFallback. Asserts the math, not the Claude branch.
    const res = await SELF.fetch("http://example.com/api/recap", {
      method: "POST",
      body: JSON.stringify({ refinedTask: "t", durationSeconds: 1500 }), // 25 min
    });
    expect(res.status).toBe(200);
    const body = await res.json() as { recap: string };
    expect(body.recap).toMatch(/25 minutes/);
  });
});
