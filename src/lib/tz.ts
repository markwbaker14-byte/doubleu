/** Anchor: weekdays at 13:00 UTC (= 10pm JST). */
export const ANCHOR_HOUR_UTC = 13;

export function formatAnchorInLocal(timeZone: string): string {
  // Compute the next Mon-Fri date at 13:00 UTC.
  const now = new Date();
  const candidate = new Date(now);
  candidate.setUTCHours(ANCHOR_HOUR_UTC, 0, 0, 0);
  if (candidate <= now) candidate.setUTCDate(candidate.getUTCDate() + 1);
  while (candidate.getUTCDay() === 0 || candidate.getUTCDay() === 6) {
    candidate.setUTCDate(candidate.getUTCDate() + 1);
  }
  const time = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
  }).format(candidate);
  return `weekdays at ${time}`;
}
