import { describe, expect, test } from "vitest";
import { computeRms } from "../../src/lib/rms";

describe("computeRms", () => {
  test("returns 0 for silent buffer", () => {
    expect(computeRms(new Float32Array(1024))).toBe(0);
  });
  test("returns roughly 0.5 for a half-amplitude sine", () => {
    const buf = new Float32Array(1024);
    for (let i = 0; i < buf.length; i++) buf[i] = 0.5 * Math.sin(i * 0.1);
    const rms = computeRms(buf);
    expect(rms).toBeGreaterThan(0.3);
    expect(rms).toBeLessThan(0.4);
  });
  test("returns 0 for empty buffer (no NaN)", () => {
    expect(computeRms(new Float32Array(0))).toBe(0);
  });
});
