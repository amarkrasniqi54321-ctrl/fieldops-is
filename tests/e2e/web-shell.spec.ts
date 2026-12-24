import { expect, test } from "@playwright/test";

test("demo uporabnik pregleda prijavo in njeno časovnico", async ({ page }, testInfo) => {
  await page.goto("/login");

  await expect(page.getByRole("heading", { name: "Prijava v FieldOps" })).toBeVisible();
  await page.screenshot({ path: `artifacts/fieldops-login-${testInfo.project.name}.png`, fullPage: true });
  await page.getByRole("button", { name: /Skrbnik/ }).click();
  await page.getByRole("button", { name: "Prikaži geslo" }).click();
  await expect(page.getByLabel("Geslo", { exact: true })).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Skrij geslo" }).click();
  await page.getByRole("button", { name: "Prijava", exact: true }).click();

  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 15_000 });
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Dobro jutro");
  await expect(page.getByRole("heading", { name: "Zahteva pozornost" })).toBeVisible();
  await expect(page.getByText("Krmilnik ne zazna ničelne točke").first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
  await page.screenshot({ path: `artifacts/fieldops-dashboard-${testInfo.project.name}.png`, fullPage: true });

  await page.getByRole("link", { name: "Prijave", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Prijave okvar" })).toBeVisible();
  await page.screenshot({ path: `artifacts/fieldops-tickets-${testInfo.project.name}.png`, fullPage: true });
  await page.getByRole("link", { name: /Močne vibracije pri visokih obratih/ }).click();

  await expect(page.getByRole("heading", { name: "Močne vibracije pri visokih obratih" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Časovnica/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
});

test("napačno geslo prikaže razumljivo napako", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Tehnik", exact: true }).click();
  await page.getByLabel("Geslo", { exact: true }).fill("napacno");
  await page.getByRole("button", { name: "Prijava", exact: true }).click();

  await expect(page.getByText("Napačen e-poštni naslov ali geslo.")).toBeVisible();
});

test("skrbnik lokalno doda, uredi in izbriše napravo", async ({ page }, testInfo) => {
  const code = `E2E-${testInfo.project.name.toUpperCase()}`;
  await page.goto("/login");
  await page.getByRole("button", { name: /Skrbnik/ }).click();
  await page.getByRole("button", { name: "Prijava", exact: true }).click();
  await page.getByRole("link", { name: "Oprema", exact: true }).click();

  await page.getByRole("button", { name: "+ Nova naprava" }).click();
  await page.getByRole("button", { name: "Dodaj napravo" }).click();
  await expect(page.getByText("Vpiši inventarno oznako.")).toBeVisible();
  await page.getByLabel("Inventarna oznaka").fill(code);
  await page.getByLabel("Ime naprave").fill("E2E merilnik");
  await page.getByLabel("Lokacija").fill("Testni laboratorij");
  await page.getByLabel("Opis").fill("Naprava za preverjanje uporabniškega toka.");
  await page.screenshot({ path: `artifacts/fieldops-asset-form-${testInfo.project.name}.png`, fullPage: true });
  await page.getByRole("button", { name: "Dodaj napravo" }).click();
  await expect(page.getByRole("status")).toContainText("je dodana");

  const card = page.getByRole("article").filter({ hasText: code });
  await card.getByRole("button", { name: "Uredi" }).click();
  await page.getByLabel("Lokacija").fill("Posodobljen laboratorij");
  await page.getByRole("button", { name: "Shrani spremembe" }).click();
  await expect(card).toContainText("Posodobljen laboratorij");

  page.once("dialog", (dialog) => dialog.accept());
  await card.getByRole("button", { name: "Izbriši" }).click();
  await expect(card).toHaveCount(0);
});

test("tehnik ne vidi skrbniških kontrol opreme", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Tehnik", exact: true }).click();
  await page.getByRole("button", { name: "Prijava", exact: true }).click();
  await page.getByRole("link", { name: "Oprema", exact: true }).click();

  await expect(page.getByRole("button", { name: "+ Nova naprava" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Uredi" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Izbriši" })).toHaveCount(0);
});

test("tehnik prijavi in uredi okvaro, skrbnik pa jo umakne", async ({ page }, testInfo) => {
  const title = `E2E okvara ${testInfo.project.name}`;
  const updatedTitle = `${title} posodobljena`;
  await page.goto("/login");
  await page.getByRole("button", { name: "Tehnik", exact: true }).click();
  await page.getByRole("button", { name: "Prijava", exact: true }).click();
  await page.getByRole("link", { name: "Prijave", exact: true }).click();
  await page.getByRole("link", { name: "+ Nova prijava" }).click();

  await page.getByRole("button", { name: "Oddaj prijavo" }).click();
  await expect(page.getByText("Naslov mora imeti vsaj 3 znake.")).toBeVisible();
  await page.getByLabel("Naslov").fill(title);
  await page.getByLabel("Opis težave").fill("Naprava se med delovanjem nepričakovano ustavi.");
  await page.getByRole("radio", { name: /Visoka/ }).check();
  await page.getByLabel("Kategorija").selectOption("ELECTRICAL");
  await page.screenshot({ path: `artifacts/fieldops-ticket-form-${testInfo.project.name}.png`, fullPage: true });
  await page.getByRole("button", { name: "Oddaj prijavo" }).click();

  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await page.getByRole("button", { name: "Uredi prijavo" }).click();
  await page.getByLabel("Naslov").fill(updatedTitle);
  await page.getByRole("button", { name: "Shrani prijavo" }).click();
  await expect(page.getByRole("heading", { name: updatedTitle })).toBeVisible();
  await expect(page.getByRole("status")).toContainText("posodobljena");

  await page.getByRole("button", { name: "Odjava" }).click();
  await page.getByRole("button", { name: /Skrbnik/ }).click();
  await page.getByRole("button", { name: "Prijava", exact: true }).click();
  await page.getByRole("link", { name: "Prijave", exact: true }).click();
  await page.getByRole("link", { name: new RegExp(updatedTitle) }).click();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Umakni prijavo" }).click();
  await expect(page.getByRole("heading", { name: "Prijave okvar" })).toBeVisible();
  await expect(page.getByText(updatedTitle)).toHaveCount(0);
});

test("tehnik ob nedosegljivem predlogu prijavo odda ročno", async ({ page }, testInfo) => {
  const title = `E2E ročni vnos ${testInfo.project.name}`;
  await page.goto("/login");
  await page.getByRole("button", { name: "Tehnik", exact: true }).click();
  await page.getByRole("button", { name: "Prijava", exact: true }).click();
  await page.getByRole("link", { name: "Prijave", exact: true }).click();
  await page.getByRole("link", { name: "+ Nova prijava" }).click();

  await page.getByLabel("Opis težave").fill("Motor se med delom nepričakovano pregreva.");
  await page.getByRole("button", { name: "Predlagaj naslov in oznake" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Prijavo lahko izpolniš ročno." })).toBeVisible();
  await expect(page).toHaveURL(/\/tickets\/new$/);

  await page.getByLabel("Naslov").fill(title);
  await page.getByRole("button", { name: "Oddaj prijavo" }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
});

test("skrbnik dodeli aktivnega tehnika odprti prijavi", async ({ page }, testInfo) => {
  const title = `E2E dodelitev ${testInfo.project.name}`;
  await page.goto("/login");
  await page.getByRole("button", { name: "Tehnik", exact: true }).click();
  await page.getByRole("button", { name: "Prijava", exact: true }).click();
  await page.getByRole("link", { name: "Prijave", exact: true }).click();
  await page.getByRole("link", { name: "+ Nova prijava" }).click();
  await page.getByLabel("Naslov").fill(title);
  await page.getByLabel("Opis težave").fill("Naprava potrebuje pregled in dodelitev aktivnega tehnika.");
  await page.getByRole("button", { name: "Oddaj prijavo" }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();

  await page.getByRole("button", { name: "Odjava" }).click();
  await page.getByRole("button", { name: /Skrbnik/ }).click();
  await page.getByRole("button", { name: "Prijava", exact: true }).click();
  await page.getByRole("link", { name: "Prijave", exact: true }).click();
  await page.getByRole("link", { name: new RegExp(title) }).click();

  const technicianSelect = page.getByLabel("Tehnik za dodelitev");
  const majaId = await technicianSelect.locator("option", { hasText: "Maja Zupan" }).getAttribute("value");
  expect(majaId).not.toBeNull();
  await technicianSelect.selectOption(majaId!);
  await page.getByRole("button", { name: "Dodeli tehnika" }).click();
  await expect(page.getByRole("status")).toContainText("Dodelitev je dodana.");
  await expect(page.getByRole("listitem").filter({ hasText: "Maja Zupan" })).toBeVisible();
  await expect(page.getByText("Tehnik dodeljen", { exact: true })).toBeVisible();
  await page.screenshot({ path: `artifacts/fieldops-assignment-${testInfo.project.name}.png`, fullPage: true });
});

test("dodeljeni tehnik izvede dovoljena statusna prehoda", async ({ page }, testInfo) => {
  const title = `E2E status ${testInfo.project.name}`;
  await page.goto("/login");
  await page.getByRole("button", { name: "Tehnik", exact: true }).click();
  await page.getByRole("button", { name: "Prijava", exact: true }).click();
  await page.getByRole("link", { name: "Prijave", exact: true }).click();
  await page.getByRole("link", { name: "+ Nova prijava" }).click();
  await page.getByLabel("Naslov").fill(title);
  await page.getByLabel("Opis težave").fill("Naprava potrebuje obravnavo in zaključek popravila.");
  await page.getByRole("button", { name: "Oddaj prijavo" }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();

  await page.getByRole("button", { name: "Odjava" }).click();
  await page.getByRole("button", { name: /Skrbnik/ }).click();
  await page.getByRole("button", { name: "Prijava", exact: true }).click();
  await page.getByRole("link", { name: "Prijave", exact: true }).click();
  await page.getByRole("link", { name: new RegExp(title) }).click();
  const technicianSelect = page.getByLabel("Tehnik za dodelitev");
  const timId = await technicianSelect.locator("option", { hasText: "Tim Novak" }).getAttribute("value");
  expect(timId).not.toBeNull();
  await technicianSelect.selectOption(timId!);
  await page.getByRole("button", { name: "Dodeli tehnika" }).click();
  await expect(page.getByRole("status")).toContainText("Dodelitev je dodana.");
  await expect(page.getByRole("listitem").filter({ hasText: "Tim Novak" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Začni obravnavo" })).toHaveCount(0);

  await page.getByRole("button", { name: "Odjava" }).click();
  await page.getByRole("button", { name: /Tehnik/ }).click();
  await page.getByRole("button", { name: "Prijava", exact: true }).click();
  await page.getByRole("link", { name: "Prijave", exact: true }).click();
  await page.getByRole("link", { name: new RegExp(title) }).click();

  await page.getByRole("button", { name: "Začni obravnavo" }).click();
  await expect(page.getByRole("status")).toContainText("Obravnava se je začela.");
  await expect(page.getByText("V obravnavi", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Zaključi prijavo" }).click();
  await expect(page.getByRole("status")).toContainText("Prijava je zaključena.");
  await expect(page.getByText("Rešeno", { exact: true })).toBeVisible();
  await expect(page.getByText("Zaključeno", { exact: true })).toBeVisible();
  await expect(page.getByText("Status spremenjen", { exact: true })).toHaveCount(2);
  await page.screenshot({ path: `artifacts/fieldops-status-${testInfo.project.name}.png`, fullPage: true });
});
