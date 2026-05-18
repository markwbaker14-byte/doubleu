import { env } from "cloudflare:test";
import { expect, it } from "vitest";

it("smoke (integration) — workers pool boots", () => {
  expect(env).toBeDefined();
});
