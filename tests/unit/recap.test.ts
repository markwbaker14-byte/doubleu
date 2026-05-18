import { describe, expect, it } from "vitest";
import { handleRecap } from "../../worker/recap";
import type { Env } from "../../worker/index";

const env: Env = {
  QUIET_ROOM: undefined as never,
  SPEND_CAP: undefined as never,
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
});
