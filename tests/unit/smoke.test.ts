import { expect, test } from "vitest";
test("smoke (unit)", () => {
  expect(1 + 1).toBe(2);
  expect(typeof window).toBe("object"); // proves happy-dom env applied
});
