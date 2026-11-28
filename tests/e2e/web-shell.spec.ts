import { expect, test } from "@playwright/test";

test("demo uporabnik pregleda prijavo in njeno časovnico", async ({ page }, testInfo) => {
  await page.goto("/login");

  await expect(page.getByRole("heading", { name: "Prijava v FieldOps" })).toBeVisible();
  await page.getByRole("button", { name: /Skrbnik/ }).click();
  await page.getByRole("button", { name: "Prijava", exact: true }).click();

  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Pozdravljen");
  await page.screenshot({ path: `artifacts/fieldops-dashboard-${testInfo.project.name}.png`, fullPage: true });

  await page.getByRole("link", { name: "Prijave", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Prijave okvar" })).toBeVisible();
  await page.getByRole("link", { name: /Močne vibracije pri visokih obratih/ }).click();

  await expect(page.getByRole("heading", { name: "Močne vibracije pri visokih obratih" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Časovnica/ })).toBeVisible();
});

test("napačno geslo prikaže razumljivo napako", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Geslo").fill("napacno");
  await page.getByRole("button", { name: "Prijava", exact: true }).click();

  await expect(page.getByText("Napačen e-poštni naslov ali geslo.")).toBeVisible();
});
