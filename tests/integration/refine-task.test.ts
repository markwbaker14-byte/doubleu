import { SELF } from "cloudflare:test";
import { describe, expect, it } from "vitest";

// NOTE: This file covers routing + input-validation paths of /api/refine-task.
// The three Claude-call branches (success, refusal-fallback, error-fallback)
// live in tests/unit/refineTask.test.ts because @cloudflare/vitest-pool-workers
// 0.16.6 does not ship a working outbound-fetch mock (cloudflare:test exports
// no `fetchMock`; the internal fetch-mock module is a no-op pass-through).
// See REPORT.md / Task 14 notes — the handler is dependency-injected so the
// Claude paths are exercised end-to-end at unit level with a fake caller.

describe("POST /api/refine-task — routing & input validation", () => {
  it("returns empty refinedTask on malformed JSON", async () => {
    const res = await SELF.fetch("http://example.com/api/refine-task", {
      method: "POST",
      body: "not json",
    });
    expect(res.status).toBe(200);
    const body = await res.json() as { refinedTask: string };
    expect(body.refinedTask).toBe("");
  });

  it("returns empty refinedTask when rawTask is missing or empty", async () => {
    const res = await SELF.fetch("http://example.com/api/refine-task", {
      method: "POST",
      body: JSON.stringify({ rawTask: "   " }),
    });
    expect(res.status).toBe(200);
    const body = await res.json() as { refinedTask: string };
    expect(body.refinedTask).toBe("");
  });

  it("404s on GET (route is POST-only)", async () => {
    const res = await SELF.fetch("http://example.com/api/refine-task", { method: "GET" });
    expect(res.status).toBe(404);
  });
});
