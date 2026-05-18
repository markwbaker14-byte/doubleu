export function validateRefinedTask(s: string): string | null {
  if (!s || typeof s !== "string") return null;
  const trimmed = s.trim();
  if (trimmed.length === 0 || trimmed.length > 80) return null;
  if (/[\n\r{}]/.test(trimmed)) return null;
  if (/^(i can'?t|i'm sorry|as an ai)/i.test(trimmed)) return null;
  return trimmed;
}

export function formatRecapFallback(durationMinutes: number): string {
  return `You sat with it for ${durationMinutes} minute${durationMinutes === 1 ? "" : "s"}. That counted.`;
}
