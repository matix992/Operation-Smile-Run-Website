import { expect, test, type Page } from "@playwright/test";

const isMobile = (page: Page) => (page.viewportSize()?.width ?? 1200) < 1040;

async function openSearch(page: Page) {
  if (isMobile(page)) {
    await page.getByRole("button", { name: "Buscar atleta" }).click();
    return page.locator("#panel-search").getByRole("combobox");
  }
  return page.locator(".site-header__search").getByRole("combobox");
}

test("homepage shows the event, previews generated from data and a working search", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Carrera Benéfica Operación Sonrisa CCS 2026");
  const top = page.getByRole("list", { name: "Primeros cinco de 5K" });
  await expect(top.getByRole("listitem")).toHaveCount(5);
  await expect(top.getByRole("listitem").first()).toContainText("17:56");
  await expect(page.getByText("1.5K: los resultados aún no han sido publicados.")).toBeVisible();
});

test("search → athlete page → rankings → back to profile → certificate → share", async ({ page, context }) => {
  await page.goto("/");
  const search = page.getByRole("combobox", { name: /Encuentra tu resultado/ });
  await search.fill("mikaela");
  const option = page.getByRole("option").first();
  await expect(option).toContainText("Mikaela Prado");
  await expect(option).toContainText("21:44");
  await search.press("ArrowDown");
  await search.press("Enter");

  await expect(page).toHaveURL(/\/resultados\/5k-[a-z0-9]{6}$/);
  const profileUrl = page.url();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Mikaela Prado");
  await expect(page.locator(".time-card__time")).toHaveText("21:44");
  await expect(page.getByRole("link", { name: /Posición general\s*7\s*de 146/ })).toBeVisible();

  // Category ranking link opens the filtered results where she appears.
  await page.getByRole("link", { name: /Posición por categoría/ }).click();
  await expect(page).toHaveURL(/genero=femenino&categoria=mayores/);
  await expect(page.getByText("1–35 de 35 resultados")).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(profileUrl);

  // Certificate downloads (PNG and PDF).
  const [png] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Descargar PNG" }).click()]);
  expect(png.suggestedFilename()).toMatch(/^certificado-mikaela-prado-5k-.*\.png$/);
  const [pdf] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Descargar PDF" }).click()]);
  expect(pdf.suggestedFilename()).toMatch(/\.pdf$/);

  // Share links are real and personalized.
  const wa = page.getByRole("link", { name: "WhatsApp" });
  const href = decodeURIComponent((await wa.getAttribute("href")) ?? "");
  expect(href).toContain("Completé los 5K");
  expect(href).toContain("21:44");
  expect(href).toContain(profileUrl.replace(/^https?:\/\/[^/]+/, ""));
  await context.grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => undefined);
  await page.getByRole("button", { name: "Copiar enlace" }).click();
  await expect(page.getByText("Enlace copiado")).toBeVisible();
});

test("global search is accent-insensitive, works by bib and from the header", async ({ page }) => {
  await page.goto("/evento");
  const box = await openSearch(page);
  await box.fill("jose");
  await expect(page.getByRole("option")).toHaveCount(2);
  await box.fill("0256");
  await expect(page.getByRole("option").first()).toContainText("Dorsal 256");
  await box.fill("xqzw");
  await expect(page.getByText("No encontramos atletas que coincidan con tu búsqueda.").first()).toBeVisible();
  await box.press("Escape");
});

test("results: filters sync to the URL, pagination and distance selection", async ({ page }) => {
  await page.goto("/resultados");
  await expect(page.getByText("1–50 de 146 resultados")).toBeVisible();
  await page.getByLabel("Género").selectOption("masculino");
  await expect(page).toHaveURL(/genero=masculino/);
  await expect(page.getByText("1–50 de 71 resultados")).toBeVisible();
  await page.getByLabel("Categoría").selectOption("master");
  await expect(page).toHaveURL(/categoria=master/);
  await expect(page.getByText("1–16 de 16 resultados")).toBeVisible();
  await page.getByRole("link", { name: "Restablecer" }).click();
  await expect(page.getByText("1–50 de 146 resultados")).toBeVisible();
  await page.getByRole("link", { name: "Página 3" }).click();
  await expect(page).toHaveURL(/page=3/);
  await expect(page.getByText("101–146 de 146 resultados")).toBeVisible();
  // Unidentified finishers are listed, not discarded, and have no profile link.
  await expect(page.getByText("Atleta sin identificar").filter({ visible: true }).first()).toBeVisible();
  // 1.5K is shown as not yet published and is not a link.
  await expect(page.getByRole("link", { name: /^1\.5K/ })).toHaveCount(0);
});

test("results export CSV and PDF", async ({ page, request }) => {
  const csv = await request.get("/api/exportar?formato=csv&distancia=5k&genero=femenino");
  expect(csv.headers()["content-type"]).toContain("text/csv");
  const body = await csv.text();
  expect(body.split("\r\n")[1]).toContain("Mikaela Prado");
  expect(body.trim().split("\r\n")).toHaveLength(74);
  const pdf = await request.get("/api/exportar?formato=pdf&distancia=5k");
  expect(pdf.headers()["content-type"]).toBe("application/pdf");
  expect((await pdf.body()).subarray(0, 4).toString()).toBe("%PDF");
  await page.goto("/resultados");
  await page.getByText("Exportar").click();
  await expect(page.getByRole("link", { name: /CSV/ }).first()).toBeVisible();
});

test("awards: podiums, gender filter and collapse all", async ({ page }) => {
  await page.goto("/premiacion?distancia=5k");
  await expect(page.locator("details[data-award-group]")).toHaveCount(8);
  await page.getByRole("link", { name: "Femenino", exact: true }).click();
  await expect(page).toHaveURL(/genero=femenino/);
  await expect(page.locator("details[data-award-group]")).toHaveCount(4);
  await expect(page.locator(".podium-card").first()).toContainText("Mikaela Prado");
  await page.getByRole("button", { name: "Contraer todo" }).click();
  await expect(page.locator("details[data-award-group][open]")).toHaveCount(0);
});

test("privacy: restricted athletes are abbreviated and have no certificate", async ({ page, request }) => {
  await page.goto("/resultados?distancia=5k&q=275");
  await page.getByRole("link", { name: "Jhoel G. B." }).first().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Jhoel G. B.");
  await expect(page.getByText(/solo el primer nombre y las iniciales/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Descargar PNG" })).toHaveCount(0);
  expect(await page.locator('meta[name="robots"]').getAttribute("content")).toContain("noindex");
  const html = await (await request.get(page.url())).text();
  expect(html).not.toContain("Bohorquez");
  const cert = await request.get(`/api/certificado/${page.url().split("/").pop()}?formato=png`);
  expect(cert.status()).toBe(403);
});

test("correction request is associated with the athlete and submitted", async ({ page }) => {
  await page.goto("/resultados?distancia=5k&q=137");
  await page.getByRole("link", { name: "Mikaela Prado" }).first().click();
  await page.getByRole("link", { name: "Solicitar corrección de resultado" }).click();
  await expect(page.getByText(/Mikaela Prado · dorsal 137 · 5K/)).toBeVisible();
  await page.getByLabel("Tu nombre").fill("Prueba E2E");
  await page.getByLabel("Correo electrónico").fill("prueba@example.com");
  await page.getByLabel("¿Qué dato es incorrecto?").selectOption("tiempo");
  await page.getByLabel("Mensaje").fill("Prueba automatizada: verificación del flujo de corrección.");
  await page.getByRole("checkbox").check();
  await page.waitForTimeout(3200); // anti-bot minimum fill time
  await page.getByRole("button", { name: "Enviar solicitud de corrección" }).click();
  await expect(page.getByText(/Recibimos tu solicitud de corrección/)).toBeVisible();
});

test("invalid athlete URLs show a helpful 404", async ({ page }) => {
  const res = await page.goto("/resultados/5k-noexiste");
  expect(res?.status()).toBe(404);
  await expect(page.getByText("No encontramos esta página")).toBeVisible();
});

test("mobile navigation menu works", async ({ page }) => {
  test.skip(!isMobile(page), "mobile only");
  await page.goto("/");
  await page.getByRole("button", { name: "Menú" }).click();
  await page.locator("#panel-menu").getByRole("link", { name: "Premiación" }).click();
  await expect(page).toHaveURL(/\/premiacion/);
});
