import { test, expect } from "@playwright/test";

test("UI shows reconnecting state when WS drops then recovers", async ({ context }) => {
  const page = await context.newPage();
  await page.goto("/");
  await page.getByRole("button", { name: /sit with us/i }).click();
  await page.getByLabel(/your name/i).fill("Drop");
  await page.getByLabel(/working on/i).fill("test");
  await page.getByRole("button", { name: /step in/i }).click();

  await expect(page.getByText(/the quiet room/i)).toBeVisible();

  await context.setOffline(true);
  await expect(page.getByText(/reconnecting/i)).toBeVisible({ timeout: 15_000 });

  await context.setOffline(false);
  await expect(page.getByText(/reconnecting/i)).not.toBeVisible({ timeout: 15_000 });
});
