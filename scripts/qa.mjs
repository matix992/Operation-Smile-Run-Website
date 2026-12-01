/**
 * Design QA: for each URL × width (375, 768, 1280, 1440) × theme (noche, crema):
 *  - horizontal overflow, console errors, one <h1>, <title> and og:title,
 *  - visible interactive elements smaller than 44×44 px,
 *  - number of large yellow (--brand-fill) areas in the first viewport,
 *  - a full-page screenshot in QA_OUT.
 *
 *   node scripts/qa.mjs http://localhost:3000 /resultados /premiacion …
 */
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
import path from "node:path";

const [base = "http://localhost:3000", ...paths] = process.argv.slice(2);
const out = process.env.QA_OUT ?? "qa-shots";
const widths = (process.env.QA_WIDTHS ?? "375,768,1280,1440").split(",").map(Number);
const themes = (process.env.QA_THEMES ?? "noche,crema").split(",");
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ channel: "chrome" });
let problems = 0;
for (const p of paths.length ? paths : ["/"]) {
  for (const width of widths) {
    for (const theme of themes) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      const errors = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(String(e)));
      await page.goto(base + p, { waitUntil: "networkidle" });
      if (theme !== "noche") await page.evaluate((t) => document.documentElement.setAttribute("data-theme", t), theme);
      await page.evaluate(() => document.fonts.ready);
      const r = await page.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const overflow = document.documentElement.scrollWidth - vw;
        const wide = overflow > 0
          ? [...document.querySelectorAll("body *")].filter((el) => el.getBoundingClientRect().right > vw + 1 && getComputedStyle(el).position !== "fixed" && !el.closest(".race-cards, .ops-podium-row, .splits-scroll, [hidden]")).slice(0, 5).map((el) => el.tagName.toLowerCase() + "." + [...el.classList].join("."))
          : [];
        const small = [...document.querySelectorAll("a, button, select, input:not([type=hidden]), summary")]
          .filter((el) => {
            const b = el.getBoundingClientRect();
            const cs = getComputedStyle(el);
            if (!b.width || !b.height || cs.visibility === "hidden") return false;
            if (el.closest("p, li.caption, .caption, .prose, .ops-runner__name, .hp-field")) return false; // inline text links, honeypot
            if (el.closest("label") && el.closest("label").getBoundingClientRect().height >= 44) return false; // input inside a 44px label
            return b.height < 44 || b.width < 44;
          })
          .slice(0, 6)
          .map((el) => `${el.tagName.toLowerCase()}${el.className ? "." + String(el.className).split(" ")[0] : ""}(${Math.round(el.getBoundingClientRect().width)}×${Math.round(el.getBoundingClientRect().height)}) "${(el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 24)}"`);
        const brand = getComputedStyle(document.documentElement).getPropertyValue("--amarillo").trim();
        const toRgb = (hex) => { const n = parseInt(hex.slice(1), 16); return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`; };
        const yellow = toRgb(brand);
        const big = [...document.querySelectorAll("body *")].filter((el) => {
          const b = el.getBoundingClientRect();
          return b.top < innerHeight && b.bottom > 0 && b.width * b.height > 12000 && getComputedStyle(el).backgroundColor === yellow;
        }).map((el) => "." + [...el.classList][0]);
        return {
          overflow, wide, small, yellow: big,
          h1: document.querySelectorAll("h1").length,
          title: document.title,
          og: document.querySelector('meta[property="og:title"]')?.getAttribute("content") ?? null,
        };
      });
      const name = `${p.replace(/[^a-z0-9]+/gi, "_") || "home"}-${width}-${theme}.png`;
      await page.screenshot({ path: path.join(out, name), fullPage: true });
      const flags = [];
      if (r.overflow > 0) flags.push(`OVERFLOW ${r.overflow}px ${r.wide.join(" ")}`);
      if (errors.length) flags.push(`CONSOLE ${errors.slice(0, 3).join(" | ")}`);
      if (r.h1 !== 1) flags.push(`H1×${r.h1}`);
      if (!r.og) flags.push("NO og:title");
      if (r.small.length) flags.push(`SMALL ${r.small.join(", ")}`);
      if (r.yellow.length > 1) flags.push(`YELLOW×${r.yellow.length} ${r.yellow.join(" ")}`);
      if (flags.length) problems++;
      console.log(`${flags.length ? "✗" : "✓"} ${p} @${width} ${theme} — "${r.title}"${flags.length ? "\n    " + flags.join("\n    ") : ""}`);
      await page.close();
    }
  }
}
await browser.close();
console.log(problems ? `\n${problems} vistas con observaciones. Capturas en ${out}/` : `\nSin observaciones. Capturas en ${out}/`);
