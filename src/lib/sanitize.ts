export function sanitizeDisplayName(input: string): string {
  if (typeof input !== "string") return "";
  // NFC normalize first so NFD/NFC forms behave identically.
  const normalized = input.normalize("NFC");
  // Strip C0 (0x00-0x1F), C1 (0x7F-0x9F), zero-width chars (ZWSP/ZWNJ/ZWJ),
  // bidi controls (LRM/RLM/LRE/RLE/PDF/LRO/RLO, LRI/RLI/FSI/PDI),
  // BOM/ZWNBSP, and SHY.
  const stripped = normalized.replace(/[\x00-\x1F\x7F-\x9F​-‏‪-‮⁦-⁩﻿­]/g, "");
  const trimmed = stripped.trim();
  // Grapheme-aware cap: Array.from iterates code points (handles surrogate pairs).
  return Array.from(trimmed).slice(0, 24).join("");
}
