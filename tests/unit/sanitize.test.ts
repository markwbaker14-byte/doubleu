import { describe, expect, test } from "vitest";
import { sanitizeDisplayName } from "../../src/lib/sanitize";

describe("sanitizeDisplayName", () => {
  test("trims whitespace", () => {
    expect(sanitizeDisplayName("  Mark  ")).toBe("Mark");
  });
  test("strips control characters", () => {
    expect(sanitizeDisplayName("Mark\x00\x07\x1F")).toBe("Mark");
  });
  test("caps at 24 chars", () => {
    expect(sanitizeDisplayName("a".repeat(50))).toBe("a".repeat(24));
  });
  test("returns empty string for null/undefined", () => {
    expect(sanitizeDisplayName(undefined as unknown as string)).toBe("");
  });
  test("preserves common diacritics + CJK", () => {
    expect(sanitizeDisplayName("ベーカー")).toBe("ベーカー");
    expect(sanitizeDisplayName("Renée")).toBe("Renée");
  });
});
