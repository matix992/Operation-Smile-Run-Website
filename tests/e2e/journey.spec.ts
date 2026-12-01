import { expect, test, type Page } from "@playwright/test";

const isMobile = (page: Page) => (page.viewportSize()?.width ?? 1200) < 760;

/** Opens the header search sheet (desktop CTA or mobile icon) and returns its combobox. */
async function openSearch(page: Page) {
  await page.getByRole("button", { name: isMobile(page) ? "Buscar corredor" : "Busca tu tiempo" }).click();
  return page.locator("#search-sheet").getByRole("combobox");
}

test("home: duo headline, top five from data, search band", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Los\s*Resultados/i);
  const top = page.getByRole("region", { name: "Primeros 5 · 5K" });
  await expect(top.getByRole("listitem")).toHaveCount(5);
  await expect(top.getByRole("listitem").first()).toContainText("17:56");
  await expect(page.getByText("Resultados aún no publicados.")).toBeVisible();
});

test("search → runner page → ranking → certificate → share", async ({ page, context }) => {
  await page.goto("/");
  const search = page.locator("#buscar").getByRole("combobox");
  await search.fill("mikaela");
  const option = page.getByRole("option").first();
  await expect(option).toContainText("Mikaela Prado");
  await expect(option).toContainText("#137");
  await search.press("ArrowDown");
  await search.press("Enter");

  await expect(page).toHaveURL(/\/resultados\/5k-[a-z0-9]{6}$/);
  const profileUrl = page.url();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/¡Lo lograste!\s*Mikaela Prado/i);
  await expect(page.locator(".finish__time")).toHaveText("21:44");
  await expect(page.locator(".ops-rank").first()).toContainText(/Puesto general\s*7\s*de 146/);

  // The category RankBox opens the filtered table with her row highlighted.
  await page.locator(".ops-rank").nth(2).getByRole("link", { name: "Ver tabla" }).click();
  await expect(page).toHaveURL(/genero=damas&categoria=mayor.*resaltar=/);
  await expect(page.getByText(/1–35 de 35/)).toBeVisible();
  await expect(page.locator(isMobile(page) ? ".ops-rrow.is-me" : "tr.is-me")).toContainText("Mikaela Prado");
  await page.goBack();
  await expect(page).toHaveURL(profileUrl);

  const [png] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: /Descargar certificado/ }).click()]);
  expect(png.suggestedFilename()).toMatch(/^certificado-finisher-mikaela-prado-5k-.*\.png$/);

  const wa = page.getByRole("link", { name: "WhatsApp" });
  const href = decodeURIComponent((await wa.getAttribute("href")) ?? "");
  expect(href).toContain("21:44");
  expect(href).toContain(profileUrl.replace(/^https?:\/\/[^/]+/, ""));
  await context.grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => undefined);
  await page.getByRole("button", { name: "Copiar enlace" }).click();
  await expect(page.getByText("Enlace copiado")).toBeVisible();
});

test("header search: accent-insensitive, by bib, keyboard and empty state", async ({ page }) => {
  await page.goto("/evento");
  const box = await openSearch(page);
  await box.fill("jose");
  await expect(page.getByRole("option").first()).toBeVisible();
  await box.fill("0256");
  await expect(page.getByRole("option").first()).toContainText("#256");
  await box.fill("xqzw");
  await expect(page.locator("#search-sheet .ops-search__empty")).toHaveText("Sin resultados. Prueba con tu número de dorsal.");
  await page.keyboard.press("Escape");
  await expect(page.locator("#search-sheet")).toBeHidden();
});

test("a bib URL redirects to the runner page", async ({ page }) => {
  await page.goto("/resultados/137");
  await expect(page).toHaveURL(/\/resultados\/5k-[a-z0-9]{6}$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/Mikaela Prado/i);
});

test("results: filters in the URL, pagination, unidentified runners", async ({ page }) => {
  await page.goto("/resultados");
  await expect(page.getByText(/1–50 de 146/)).toBeVisible();
  if (isMobile(page)) await page.getByRole("button", { name: /^Filtros/ }).click();
  await page.getByLabel("Género").selectOption("varones");
  await expect(page).toHaveURL(/genero=varones/);
  await expect(page.getByText(/1–50 de 71/)).toBeVisible();
  if (isMobile(page)) await page.getByRole("button", { name: /^Filtros/ }).click();
  await page.getByLabel("Categoría").selectOption("master");
  await expect(page).toHaveURL(/categoria=master/);
  await expect(page.getByText(/1–16 de 16/)).toBeVisible();
  await page.goto("/resultados?distancia=5k&page=3");
  await expect(page.getByText(/101–146 de 146/)).toBeVisible();
  await expect(page.getByText("Corredor sin identificar").filter({ visible: true }).first()).toBeVisible();
});

test("CSV export of the current view", async ({ page, request }) => {
  const csv = await request.get("/api/exportar?formato=csv&distancia=5k&genero=damas");
  expect(csv.headers()["content-type"]).toContain("text/csv");
  const body = await csv.text();
  expect(body.split("\r\n")[1]).toContain("Mikaela Prado");
  expect(body.trim().split("\r\n")).toHaveLength(74);
  await page.goto("/resultados?distancia=5k&genero=damas");
  expect(await page.getByRole("link", { name: "Descargar CSV" }).getAttribute("href")).toContain("genero=damas");
});

test("awards: no double award and gender pills", async ({ page }) => {
  await page.goto("/premiacion?distancia=5k");
  await page.getByRole("link", { name: "Damas", exact: true }).click();
  await expect(page).toHaveURL(/genero=damas/);
  const general = page.getByRole("region", { name: "General" });
  await expect(general.locator(".ops-podium").first()).toContainText("Mikaela Prado");
  // She won General Damas, so she is not repeated in Mayor Damas.
  await expect(page.getByRole("region", { name: "Mayor" })).not.toContainText("Mikaela Prado");
});

test("privacy: minors are abbreviated and have no certificate", async ({ page, request }) => {
  await page.goto("/resultados/275");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/Jhoel G\. B\./i);
  await expect(page.getByText(/solo el primer nombre y las iniciales/)).toBeVisible();
  await expect(page.getByRole("link", { name: /Descargar certificado/ })).toHaveCount(0);
  expect(await page.locator('meta[name="robots"]').getAttribute("content")).toContain("noindex");
  const html = await (await request.get(page.url())).text();
  expect(html).not.toContain("Bohorquez");
  const cert = await request.get(`/api/certificado/${page.url().split("/").pop()}?formato=png`);
  expect(cert.status()).toBe(403);
});

test("correction request link carries the runner", async ({ page }) => {
  await page.goto("/resultados/137");
  await page.getByRole("link", { name: "Solicitar corrección" }).click();
  await expect(page).toHaveURL(/\/contacto\?tipo=correccion&entrada=5k-/);
  await expect(page.getByText(/Dorsal 137/).first()).toBeVisible();
});

test("unknown runner URLs show a helpful 404", async ({ page }) => {
  const res = await page.goto("/resultados/5k-noexiste");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/Esta página no está/i);
});

test("mobile menu", async ({ page }) => {
  test.skip(!isMobile(page), "mobile only");
  await page.goto("/");
  await page.getByRole("button", { name: "Abrir menú" }).click();
  await page.locator("#menu-sheet").getByRole("link", { name: "Premiación" }).click();
  await expect(page).toHaveURL(/\/premiacion/);
});
