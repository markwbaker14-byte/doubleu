import { describe, expect, it } from "vitest";
import { handleRecap } from "../../worker/recap";
import type { Env } from "../../worker/index";

// Fake KV: get -> null means "uncapped"; put is a no-op. Keeps isCapped()
// and incrementUsage() callable in unit tests without a real KV binding.
const fakeKv = {
  get: async () => null,
  put: async () => {},
  list: async () => ({ keys: [], list_complete: true, cacheStatus: null }),
  delete: async () => {},
} as unknown as KVNamespace;

const env: Env = {
  QUIET_ROOM: undefined as never,
  SPEND_CAP: fakeKv,
  ANTHROPIC_API_KEY: "test-key",
  ANTHROPIC_MODEL: "claude-haiku-4-5-20251001",
};

function makeReq(body: unknown): Request {
  return new Request("http://example.com/api/recap", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

describe("handleRecap", () => {
  it("returns Claude's recap when API is happy", async () => {
    const claude = async () => "You spent 25 minutes with the intro. That counted.";
    const res = await handleRecap(
      makeReq({ refinedTask: "Open the doc", durationSeconds: 25 * 60 }),
      env,
      { claude }
    );
    const body = await res.json() as { recap: string };
    expect(body.recap).toMatch(/25 minutes/);
  });

  it("falls back to template on API error", async () => {
    const claude = async () => { throw new Error("boom"); };
    const res = await handleRecap(
      makeReq({ refinedTask: "Open the doc", durationSeconds: 47 * 60 }),
      env,
      { claude }
    );
    const body = await res.json() as { recap: string };
    expect(body.recap).toBe("You sat with it for 47 minutes. That counted.");
  });

  it("falls back when Claude returns invalid output (braces)", async () => {
    const claude = async () => "Nice work { weird }";
    const res = await handleRecap(
      makeReq({ refinedTask: "thesis", durationSeconds: 30 * 60 }),
      env,
      { claude }
    );
    const body = await res.json() as { recap: string };
    expect(body.recap).toMatch(/^You sat with it for 30 minutes/);
  });

  it("falls back when Claude returns empty string", async () => {
    const claude = async () => "";
    const res = await handleRecap(
      makeReq({ refinedTask: "thesis", durationSeconds: 15 * 60 }),
      env,
      { claude }
    );
    const body = await res.json() as { recap: string };
    expect(body.recap).toMatch(/15 minutes/);
  });

  it("clamps absurd durations to 24h ceiling", async () => {
    const claude = async () => { throw new Error("boom"); };
    // Number.MAX_SAFE_INTEGER seconds; without the clamp, formatRecapFallback would
    // render "Infinity" or a billion-digit number.
    const res = await handleRecap(
      makeReq({ refinedTask: "thesis", durationSeconds: Number.MAX_SAFE_INTEGER }),
      env,
      { claude }
    );
    const body = await res.json() as { recap: string };
    expect(body.recap).toBe("You sat with it for 1440 minutes. That counted.");
  });
});
