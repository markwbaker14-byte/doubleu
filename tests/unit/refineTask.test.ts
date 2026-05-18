import { describe, expect, it } from "vitest";
import { handleRefineTask } from "../../worker/refineTask";
import type { Env } from "../../worker/index";

// Minimal env stub — handler doesn't touch DO bindings on this code path.
// SPEND_CAP needs a working fake so isCapped() can be called without throwing;
// returning null from get() means "uncapped" so the Claude branches still run.
const fakeKv = {
  get: async () => null,
  put: async () => {},
  list: async () => ({ keys: [], list_complete: true, cacheStatus: null }),
  delete: async () => {},
} as unknown as KVNamespace;

const env = {
  QUIET_ROOM: undefined as never,
  SPEND_CAP: fakeKv,
  ANTHROPIC_API_KEY: "test-key",
  ANTHROPIC_MODEL: "claude-haiku-4-5-20251001",
} as unknown as Env;

function makeReq(body: unknown): Request {
  return new Request("http://example.com/api/refine-task", {
    method: "POST",
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("handleRefineTask — Claude branches", () => {
  it("returns the model's refined task on a normal response", async () => {
    const claude = async () => "Open the doc. Type one word.";
    const res = await handleRefineTask(makeReq({ rawTask: "write thesis intro" }), env, { claude });
    const body = await res.json() as { refinedTask: string };
    expect(body.refinedTask).toBe("Open the doc. Type one word.");
  });

  it("falls back to rawTask (capped at 80 chars) when Claude returns a refusal", async () => {
    const claude = async () => "I'm sorry, I can't help with that.";
    const res = await handleRefineTask(makeReq({ rawTask: "write thesis intro" }), env, { claude });
    const body = await res.json() as { refinedTask: string };
    expect(body.refinedTask).toBe("write thesis intro");
  });

  it("falls back to rawTask when the Claude call throws", async () => {
    const claude = async () => { throw new Error("boom"); };
    const res = await handleRefineTask(makeReq({ rawTask: "write thesis intro" }), env, { claude });
    const body = await res.json() as { refinedTask: string };
    expect(body.refinedTask).toBe("write thesis intro");
  });

  it("fallback respects the 80-char cap", async () => {
    const long = "x".repeat(150);
    const claude = async () => { throw new Error("boom"); };
    const res = await handleRefineTask(makeReq({ rawTask: long }), env, { claude });
    const body = await res.json() as { refinedTask: string };
    expect(body.refinedTask.length).toBe(80);
  });

  it("falls back when Claude returns invalid output (braces in response)", async () => {
    const claude = async () => "Open the doc { type one word }.";
    const res = await handleRefineTask(makeReq({ rawTask: "write thesis intro" }), env, { claude });
    const body = await res.json() as { refinedTask: string };
    expect(body.refinedTask).toBe("write thesis intro");
  });
});
