import { test, expect } from "@playwright/test";

test("7th visitor sees the full-room state", async ({ browser }) => {
  const contexts = await Promise.all(
    Array.from({ length: 6 }, () => browser.newContext())
  );
  const pages = await Promise.all(contexts.map(async (c, i) => {
    const p = await c.newPage();
    await p.goto("/");
    await p.getByRole("button", { name: /sit with us/i }).click();
    await p.getByLabel(/your name/i).fill(`User${i}`);
    await p.getByLabel(/working on/i).fill("focus");
    await p.getByRole("button", { name: /step in/i }).click();
    return p;
  }));

  const seventh = await browser.newContext();
  const sp = await seventh.newPage();
  await sp.goto("/");
  await sp.getByRole("button", { name: /sit with us/i }).click();
  await sp.getByLabel(/your name/i).fill("Seventh");
  await sp.getByLabel(/working on/i).fill("oops");
  await sp.getByRole("button", { name: /step in/i }).click();

  await expect(sp.getByText(/full right now/i)).toBeVisible({ timeout: 10_000 });

  for (const c of contexts) await c.close();
  await seventh.close();
});
