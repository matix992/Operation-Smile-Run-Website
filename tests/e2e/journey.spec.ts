import { expect, test, type Page } from "@playwright/test";
import { containsWord, restrictedSurnames } from "../fixtures/restricted-names";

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

  // "Tu logro, para siempre": she won General Damas, so hers is the podium certificate.
  const logro = page.getByRole("region", { name: /Tu logro/ });
  await expect(logro.getByText("Certificado de podio · 1.° General Damas")).toBeVisible();
  const [pdf] = await Promise.all([page.waitForEvent("download"), logro.getByRole("link", { name: "Descargar certificado" }).click()]);
  expect(pdf.suggestedFilename()).toBe("Certificado_Podio_1_OPSRUN26_Dorsal-137.pdf");
  await expect(logro.getByText("Tu certificado está listo.")).toBeVisible();
  const [story] = await Promise.all([page.waitForEvent("download"), logro.getByRole("link", { name: "Descargar historia" }).click()]);
  expect(story.suggestedFilename()).toBe("Historia_Podio_1_OPSRUN26_Dorsal-137.png");
  // Either native file sharing or the Instagram fallback, depending on the browser.
  await expect(logro.getByRole("button", { name: "Compartir historia" }).or(logro.getByRole("link", { name: "Abrir Instagram" }))).toBeVisible();

  // Enlarged preview: modal dialog, Escape closes it and focus returns to the opener.
  const view = logro.getByRole("button", { name: "Ver certificado" });
  await view.click();
  const dialog = page.getByRole("dialog", { name: "Tu certificado de podio" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("img")).toHaveJSProperty("naturalWidth", 1685);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(view).toBeFocused();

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
  const surnames = restrictedSurnames(); // from the private records when present; never committed
  for (const s of surnames) expect(containsWord(html, s), "apellido de un menor en la página").toBe(false);
  const id = page.url().split("/").pop();
  for (const path of [`/api/certificado/${id}?formato=png`, `/api/certificado/${id}?formato=pdf`, `/api/historia/${id}`]) {
    const res = await request.get(path);
    expect(res.status()).toBe(403);
    const body = await res.text();
    for (const s of surnames) expect(containsWord(body, s), "apellido de un menor en la respuesta").toBe(false);
  }
});

test("export routes: verified headers, file names, input validation", async ({ request }) => {
  const page = await request.get("/resultados/137", { maxRedirects: 0 });
  const id = (page.headers()["location"] ?? "").split("/").pop()!;
  expect(id).toMatch(/^5k-/);
  const pdf = await request.get(`/api/certificado/${id}?formato=pdf&descargar=1`);
  expect(pdf.status()).toBe(200);
  expect(pdf.headers()["content-type"]).toBe("application/pdf");
  expect(pdf.headers()["content-disposition"]).toContain('attachment; filename="Certificado_Podio_1_OPSRUN26_Dorsal-137.pdf"');
  expect(pdf.headers()["x-export-entry"]).toBe(id);
  const fp = pdf.headers()["x-export-fingerprint"]!;
  expect(fp).toMatch(/^[0-9a-f]{8}$/);
  expect((await pdf.body()).subarray(0, 5).toString()).toBe("%PDF-");
  const story = await request.get(`/api/historia/${id}?v=${fp}`);
  expect(story.headers()["content-type"]).toBe("image/png");
  expect(story.headers()["cache-control"]).toContain("immutable");
  const again = await request.get(`/api/historia/${id}`, { headers: { "If-None-Match": story.headers()["etag"]! } });
  expect(again.status()).toBe(304);
  expect((await request.get(`/api/certificado/${id}?formato=docx`)).status()).toBe(400);
  expect((await request.get("/api/historia/..%2F..%2Fetc")).status()).toBe(400);
  expect((await request.get("/api/historia/5k-noexiste")).status()).toBe(404);
});

test("exports follow the runner on screen: A → B → A without a reload", async ({ page }) => {
  const logro = page.getByRole("region", { name: /Tu logro/ });
  const download = async (name: "Descargar certificado" | "Descargar historia") => {
    const [d] = await Promise.all([page.waitForEvent("download"), logro.getByRole("link", { name }).click()]);
    return d.suggestedFilename();
  };
  await page.goto("/resultados/137");
  await logro.scrollIntoViewIfNeeded(); // starts A's Story prefetch where sharing is supported
  const a = page.url();

  // Client-side navigation to B while A's files may still be in flight.
  const search = await openSearch(page);
  await search.fill("101");
  await expect(page.getByRole("option").first()).toContainText("#101");
  await search.press("ArrowDown");
  await search.press("Enter");
  await expect(page).not.toHaveURL(a);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/Mijael Chara Flores/i);
  expect(await download("Descargar certificado")).toMatch(/_OPSRUN26_Dorsal-101\.pdf$/);
  expect(await download("Descargar historia")).toMatch(/_OPSRUN26_Dorsal-101\.png$/);

  await page.goBack();
  await expect(page).toHaveURL(a);
  expect(await download("Descargar historia")).toMatch(/_OPSRUN26_Dorsal-137\.png$/);
  expect(await download("Descargar certificado")).toMatch(/_OPSRUN26_Dorsal-137\.pdf$/);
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
