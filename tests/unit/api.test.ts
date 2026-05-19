import { afterEach, describe, expect, it, vi } from "vitest";
import { recap } from "../../src/lib/api";

// These tests exercise the catch-branch fallback in src/lib/api.ts:recap.
// We force fetch to reject so the function falls into its local string
// formatter, which must mirror worker/validation.ts:formatRecapFallback
// (pluralization + non-negative minutes).

afterEach(() => {
  vi.restoreAllMocks();
});

describe("recap() fallback", () => {
  it("uses singular 'minute' for exactly 1 minute (60s)", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("net"));
    const out = await recap("task", 60, "anon");
    expect(out).toBe("You sat with it for 1 minute. That counted.");
  });

  it("uses plural 'minutes' for 2 minutes (120s)", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("net"));
    const out = await recap("task", 120, "anon");
    expect(out).toBe("You sat with it for 2 minutes. That counted.");
  });

  it("clamps negative durationSeconds to 0 minutes", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("net"));
    const out = await recap("task", -180, "anon");
    // 0 !== 1, so the unit is "minutes".
    expect(out).toBe("You sat with it for 0 minutes. That counted.");
  });
});
