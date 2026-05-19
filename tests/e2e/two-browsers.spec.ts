import { test, expect, type BrowserContext } from "@playwright/test";

async function joinAs(context: BrowserContext, name: string, task: string) {
  const page = await context.newPage();
  await page.goto("/");
  await page.getByRole("button", { name: /sit with us/i }).click();
  await page.getByLabel(/your name/i).fill(name);
  await page.getByLabel(/working on/i).fill(task);
  await page.getByRole("button", { name: /step in/i }).click();
  return page;
}

test("two users see each other in The Quiet Room", async ({ browser }) => {
  const ctxA = await browser.newContext();
  const ctxB = await browser.newContext();
  const a = await joinAs(ctxA, "Alex", "ship draft");
  const b = await joinAs(ctxB, "Bea", "deep work");

  await expect(a.getByText("Bea")).toBeVisible({ timeout: 8_000 });
  await expect(b.getByText("Alex")).toBeVisible({ timeout: 8_000 });

  await ctxA.close(); await ctxB.close();
});
