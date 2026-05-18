import { describe, expect, test } from "vitest";
import { formatAnchorInLocal } from "../../src/lib/tz";

describe("formatAnchorInLocal", () => {
  // Anchor: weekdays 13:00 UTC.
  test("formats anchor in NY timezone (handles EDT or EST)", () => {
    const formatted = formatAnchorInLocal("America/New_York");
    // 13:00 UTC = 9 AM EDT (summer) or 8 AM EST (winter)
    expect(formatted).toMatch(/(8:00 AM|9:00 AM)/);
  });
  test("formats anchor in Tokyo", () => {
    const formatted = formatAnchorInLocal("Asia/Tokyo");
    expect(formatted).toMatch(/10:00 PM/);
  });
  test("includes the day-of-week qualifier", () => {
    const formatted = formatAnchorInLocal("America/New_York");
    expect(formatted.toLowerCase()).toContain("weekday");
  });
});
