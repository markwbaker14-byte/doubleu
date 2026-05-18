import { beforeEach, describe, expect, test } from "vitest";
import { getOrCreateAnonId } from "../../src/lib/anonId";

describe("getOrCreateAnonId", () => {
  beforeEach(() => localStorage.clear());

  test("generates a UUID on first call", () => {
    const id = getOrCreateAnonId();
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
  });

  test("returns the same UUID on subsequent calls", () => {
    const a = getOrCreateAnonId();
    const b = getOrCreateAnonId();
    expect(a).toBe(b);
  });
});
