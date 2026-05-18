export function sanitizeDisplayName(input: string): string {
  if (typeof input !== "string") return "";
  // Strip C0 (0x00-0x1F) and C1 (0x7F-0x9F) control characters
  const stripped = input.replace(/[\x00-\x1F\x7F-\x9F]/g, "");
  const trimmed = stripped.trim();
  return trimmed.slice(0, 24);
}
