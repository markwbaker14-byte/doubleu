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
  test("NFC normalizes decomposed input", () => {
    // NFD form: R + e + n + e + COMBINING ACUTE (U+0301) + e? No — "Renée" NFD
    // is R(0x52) e(0x65) n(0x6E) e(0x65) ́(0x0301) e(0x65) — 6 code points.
    // NFC form: R e n é e — 5 code points.
    const nfd = "Renée";
    const nfc = "Renée";
    expect(Array.from(nfd).length).toBe(6);
    expect(Array.from(nfc).length).toBe(5);
    const out = sanitizeDisplayName(nfd);
    expect(out).toBe(nfc);
    expect(Array.from(out).length).toBe(5);
  });
  test("surrogate-pair grapheme-aware cap", () => {
    // 𠮷 (U+20BB7) is outside the BMP — one code point, two UTF-16 code units.
    const out = sanitizeDisplayName("\u{20BB7}".repeat(50));
    expect(Array.from(out).length).toBe(24);
    expect(out.length).toBe(48); // UTF-16 code units = 2 per char × 24
  });
  test("strips bidi override (RLO)", () => {
    // M + RLO (U+202E) + a r k
    expect(sanitizeDisplayName("M‮ark")).toBe("Mark");
  });
  test("strips zero-width space (ZWSP)", () => {
    // M a + ZWSP (U+200B) + r k
    expect(sanitizeDisplayName("Ma​rk")).toBe("Mark");
  });
});
