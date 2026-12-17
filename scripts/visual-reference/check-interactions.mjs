// Exercise a generated production build without starting the desktop shell.
import { createRequire } from "node:module";
import { resolve, extname, sep } from "node:path";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";

const root = resolve(process.argv[2]);
const { chromium, expect } = createRequire(resolve(process.argv[3] ?? root, "package.json"))("@playwright/test");
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1100, height: 800 }, locale: "en-US" });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.route("**/*", async route => {
    const url = new URL(route.request().url());
    const path = resolve(root, "dist", "." + (url.pathname === "/" ? "/index.html" : url.pathname));
    if (url.origin !== "http://localhost" || !path.startsWith(resolve(root, "dist") + sep)) return route.abort();
    const contentType = { ".html": "text/html", ".js": "application/javascript", ".css": "text/css", ".woff2": "font/woff2" }[extname(path)];
    try {
      await route.fulfill({ contentType, body: await readFile(path) });
    } catch { await route.abort(); }
  });
  const appearance = existsSync(resolve(root, "src/router.svelte.ts")) ? "/appearance" : "?category=appearance";
  await page.goto("http://localhost/#/settings" + appearance);
  const settings = page.locator("[data-interactions]");
  const panel = page.locator("dialog[data-commands]");
  const input = panel.locator("input");
  const opener = settings.locator("[aria-keyshortcuts]");
  const html = page.locator("html");
  const press = key => page.keyboard.press(key);
  try {
    await expect(settings).toBeVisible();
    await opener.click();
    await expect(input).toBeFocused();
    await press("ArrowDown");
    await expect(panel.locator("[data-current]")).toHaveId("command-lightMode");
    await press("Escape");
    await expect(opener).toBeFocused();
    await press("Control+k");
    await input.fill("zzz");
    await expect(panel.locator("[role=status]")).toBeVisible();
    await press("Enter");
    await expect(panel).toBeVisible();
    await input.fill("spacing compact");
    await press("Enter");
    await expect(html).toHaveAttribute("data-density", "compact");
    const selects = settings.locator("select");
    await selects.nth(1).selectOption("round");
    await selects.nth(3).selectOption("glass");
    await page.reload();
    await expect(html).toHaveAttribute("data-density", "compact");
    await expect(html).toHaveAttribute("data-corners", "round");
    await expect(selects.nth(3)).toHaveValue("glass");
    await page.emulateMedia({ reducedMotion: "reduce", forcedColors: "active" });
    await expect(html).toHaveAttribute("data-motion", "reduced");
    await expect(html).toHaveAttribute("data-surface", "opaque");
    await page.emulateMedia({ reducedMotion: "no-preference", forcedColors: "none" });
    await expect(html).toHaveAttribute("data-surface", "glass");
    await selects.nth(2).selectOption("off");
    const preview = settings.locator(".interaction-preview");
    await settings.locator("button").first().dblclick();
    await expect(preview).toHaveAttribute("data-shown", "true");
    await settings.locator("button").last().click();
    await expect(html).toHaveAttribute("data-motion", "full");
    await expect(html).toHaveAttribute("data-density", "standard");
    assert.deepEqual(errors, []);
    console.log("Passed", root);
  } catch (e) {
    console.error(root, errors, (await page.locator("body").innerText()).slice(0,250));
    throw e;
  }
} finally {
  await browser.close();
}
