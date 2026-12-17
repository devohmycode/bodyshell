// Compare the same interaction outcomes across hosts. Compare pixels only within a host.
import assert from "node:assert/strict";
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";
import { launchElectron } from "../bench-interactions/electron.mjs";
import { launchTauri } from "../bench-interactions/tauri.mjs";

const [, , directory, output, ...targets] = process.argv;
assert(directory && output, "node capture.mjs PROJECTS OUTPUT [react vue electron tauri standalone-react standalone-vue]");
const root = resolve(directory);
const inputs = JSON.parse(await readFile(new URL("cases.json", import.meta.url), "utf8"));
const hosts = ["react", "vue", "electron", "tauri", "standalone-react", "standalone-vue"];

async function open(target, stack, project, playwright) {
  if (target === "electron") return launchElectron({ project, playwright });
  if (target === "tauri") return launchTauri({ project, playwright });
  const standalone = target.startsWith("standalone-");
  async function web() {
    const vite = await import(pathToFileURL(join(project, "node_modules/vite/dist/node/index.js")));
    const server = await vite.preview({ root: project, configFile: false, preview: { host: "127.0.0.1", port: 0 } });
    return { url: "http://127.0.0.1:" + server.httpServer.address().port, close: () => server.close() };
  }
  const host = standalone ? await (await import("./standalone/index.mjs")).standalone(project, stack) : await web();
  let browser;
  async function close() {
    try { await browser?.close(); } finally { await host.close(); }
  }
  try {
    browser = await playwright.chromium.launch();
    const page = await browser.newPage({ locale: "en-US",
      viewport: { width: inputs.viewport.width, height: inputs.viewport.web } });
    if (!standalone) await page.goto(host.url);
    return { page, close, url: host.url };
  } catch (error) {
    await close();
    throw error;
  }
}

async function exercise({ page, url }, target, stack, theme, slug, expect) {
  const detached = target.startsWith("standalone-");
  const react = stack === "react";
  const dir = resolve(output, target, theme);
  await mkdir(dir, { recursive: true });
  const shots = [];
  const ref = key => page.locator("[data-reference=" + key + "]");
  const button = name => page.getByRole("button", { name, exact: true });
  const family = async name => page.evaluate(value => { location.hash = "/components?family=" + value; }, name);
  const capture = async (name, region) => {
    await page.evaluate(() => document.fonts.ready.then(() => true));
    // Let pending layout and the compositor's backdrop layer reach the screen.
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
    const file = name + ".png";
    await (region ?? page).screenshot({ path: join(dir, file), animations: "disabled", caret: "hide", scale: "css" });
    shots.push(file);
  };
  await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce", contrast: "no-preference" });
  if (detached) {
    const address = new URL(url);
    address.searchParams.set("theme", theme);
    await page.goto(address.href);
  } else {
    await page.evaluate(({ slug, react, theme, surfaceEffects }) => {
      // Vue's page overlay includes a fresh random texture. Isolate the material's fixed grain.
      const overlay = { noise: 0, opacity: 0 };
      const preferences = react ? { mode: theme, language: "en" } :
        { theme, overlays: { shared: overlay, components: overlay, settings: overlay } };
      localStorage.setItem(slug + (react ? ".preferences" : ".appearance"), JSON.stringify({ ...preferences, surfaceEffects }));
      if (!react) localStorage.setItem(slug + ".language", "en");
      localStorage.removeItem(slug + ".commands");
      history.replaceState(null, "", "#/");
    }, { slug, react, theme, surfaceEffects: inputs.surface });
    await page.reload();
    await page.locator("main").first().waitFor();
    await family(react ? "interface" : "controls");
  }
  const toggle = detached ? ref("toggle") : button(inputs.toggleLabel);
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  if (detached) await expect(ref("surface")).toHaveCSS("backdrop-filter", "none");
  await expect.poll(() => page.evaluate(() => document.documentElement.classList.contains("dark"))).toBe(theme === "dark");
  await toggle.press(inputs.toggle);
  await expect(toggle).toHaveAttribute("aria-pressed", String(inputs.final.pressed));
  if (!detached) {
    for (const mode of ["full", "reduced", "off"]) {
      await expect(page.locator("[data-preview=" + mode + "]")).toHaveCSS("opacity", "1");
    }
  }
  await toggle.evaluate(element => element.scrollIntoView({ block: "center" }));
  await capture("control", detached ? undefined : page.locator("section").filter({ has: toggle }).last());
  const pressed = await toggle.getAttribute("aria-pressed");
  if (!detached) await page.evaluate(hash => { location.hash = hash; },
    react ? "/settings?category=appearance" : "/settings/appearance");
  const surface = detached ? ref("surface") : page.locator(".surface-example");
  await expect(surface).toHaveCSS("backdrop-filter", inputs.final.filter);
  const material = await surface.evaluate(el => ({
    grain: Number(getComputedStyle(el).getPropertyValue("--surface-grain")),
    opacity: parseFloat(getComputedStyle(el).getPropertyValue("--surface-opacity")),
  }));
  assert.equal(material.grain, inputs.surface.grain / 100);
  assert(material.opacity >= inputs.surface.opacity && material.opacity <= 100);
  const filter = await surface.evaluate(el => getComputedStyle(el).backdropFilter);
  await capture("surface", detached ? surface : page.locator(".surface-preview"));
  if (!detached) await family(react ? "interface" : "overlays");
  const opener = detached ? ref("open") : button(react ? "Open the command palette" : "Open the palette");
  await opener.focus();
  await opener.press("Enter");
  const dialog = page.getByRole("dialog").filter({ has: page.getByRole("combobox") });
  const search = dialog.getByRole("combobox");
  await search.fill(inputs.query);
  await expect(dialog.getByText(inputs.final.label, { exact: true }).first()).toBeVisible();
  await expect(search).toBeFocused();
  await capture("command", dialog);
  await search.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
  const focusRestored = await opener.evaluate(el => el === document.activeElement);
  await opener.press("Enter");
  await search.fill(inputs.query);
  await expect(dialog.getByText(inputs.final.label, { exact: true }).first()).toBeVisible();
  await search.press("Enter");
  await expect(dialog).toBeHidden();
  const expected = inputs.final.messages[detached ? "standalone" : stack];
  const result = detached ? ref("result") : page.locator(react ? '[data-slot="toast-host"]' : ".toasts")
    .getByText(expected, { exact: true });
  await expect(result).toBeVisible();
  await expect(result).toHaveText(expected);
  const message = (await result.innerText()).trim();
  await expect(opener).toBeFocused();
  if (detached) {
    await expect(page.getByRole("heading", { name: inputs.final.title })).toBeVisible();
  }
  await capture("result", detached ? surface : result);
  const environment = await page.evaluate(() => ({
    width: innerWidth, height: innerHeight, scale: devicePixelRatio, engine: navigator.userAgent,
  }));
  assert.equal(environment.width, inputs.viewport.width);
  assert.equal(environment.height, inputs.viewport[target] ?? inputs.viewport.web);
  const outcome = { target, theme, environment, inputs, shots, message, pressed, filter, material, focusRestored };
  await writeFile(join(dir, "state.json"), JSON.stringify(outcome, null, 2) + "\n");
  console.log(target, theme, message, environment.width, environment.height);
}

const selected = targets.length ? targets : hosts;
const driver = createRequire(join(root, ["vue", "tauri", "standalone-vue"].includes(selected[0]) ? "vue" : "react", "package.json"));
const { expect } = driver("@playwright/test");
for (const target of selected) {
  assert(hosts.includes(target), "Unknown target " + target);
  const stack = ["react", "electron", "standalone-react"].includes(target) ? "react" : "vue";
  const project = join(root, stack);
  const require = createRequire(join(project, "package.json"));
  assert.equal(require("playwright/package.json").version, driver("playwright/package.json").version);
  const app = await open(target, stack, project, driver("playwright"));
  try {
    app.page.setDefaultTimeout(10000);
    for (const theme of ["light", "dark"]) await exercise(app, target, stack, theme, require("./package.json").name, expect);
  } finally {
    await app.close();
  }
}
if (hosts.every(host => selected.includes(host))) {
  await copyFile(new URL("index.html", import.meta.url), resolve(output, "index.html"));
}
