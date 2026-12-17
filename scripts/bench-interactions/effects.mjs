// Run against generated full projects. Screenshots and raw observations stay outside the templates.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { pathToFileURL } from "node:url";
import { summary } from "./stats.mjs";

const [, , target, directory, output, flag] = process.argv;
const stack = { react: "react", vue: "vue", electron: "react", tauri: "vue" }[target];
assert(stack && directory && output && (!flag || flag === "--software"),
  "effects.mjs react|vue|electron|tauri PROJECT OUTPUT [--software]");
const software = flag === "--software";
const project = resolve(directory);
const playwright = createRequire(resolve(project, "package.json"))("playwright");
const folder = resolve(output, target + (software ? "-software" : ""));
await mkdir(folder, { recursive: true });

async function launch() {
  const options = { project, playwright, software };
  if (target === "electron") return (await import("./electron.mjs")).launchElectron(options);
  if (target === "tauri") return (await import("./tauri.mjs")).launchTauri(options);
  const { preview } = await import(pathToFileURL(resolve(project, "node_modules/vite/dist/node/index.js")));
  const server = await preview({ root: project, configFile: false, preview: { host: "127.0.0.1", port: 0 } });
  let browser;
  async function close() {
    try { await browser?.close(); } finally { await server.close(); }
  }
  try {
    browser = await playwright.chromium.launch({ args: software ? ["--disable-gpu", "--disable-webgl"] : [] });
    const page = await browser.newPage({ locale: "en-US", viewport: { width: 1280, height: 800 } });
    await page.goto("http://127.0.0.1:" + server.httpServer.address().port);
    return { page, close };
  } catch (error) {
    await close();
    throw error;
  }
}

// Install before mounting the gallery. Count real callbacks, including recursive requests,
// and the copies from the shared WebGL renderer to each visible stage.
function instrument() {
  let frames = 0, copies = 0;
  const schedule = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = callback => schedule(time => {
    frames++;
    callback(time);
  });
  const context = CanvasRenderingContext2D.prototype;
  const draw = context.drawImage;
  context.drawImage = function (...args) {
    if (this.canvas.parentElement?.matches("[data-slot=glass-stage]")) copies++;
    return draw.apply(this, args);
  };
  window.sampleSurface = () => {
    const animations = document.getAnimations().filter(a => a.playState === "running" &&
      a.effect?.target?.closest("[data-slot=glass-stage], .surface-example")).length;
    const counts = { frames, copies, animations };
    frames = copies = 0;
    return counts;
  };
}

async function probe(page, cdp) {
  const snapshot = async () => {
    const { metrics } = await cdp.send("Performance.getMetrics");
    return Object.fromEntries(metrics.map(({ name, value }) => [name, value]));
  };
  await delay(1200);
  await page.evaluate(() => window.sampleSurface());
  let before = await snapshot();
  const windows = [];
  for (let i = 0; i < 5; i++) {
    await delay(1000);
    const after = await snapshot();
    const counts = await page.evaluate(() => window.sampleSurface());
    const taskMs = 1000 * (after.TaskDuration - before.TaskDuration) / (after.Timestamp - before.Timestamp);
    windows.push({ ...counts, taskMs });
    before = after;
  }
  return { windows, taskMsPerSecond: summary(windows.map(w => w.taskMs)) };
}

async function move(stage) {
  return stage.evaluate(async element => {
    const next = () => new Promise(resolve => requestAnimationFrame(resolve));
    const intervals = [];
    const previous = element.style.translate;
    let last = await next();
    for (let i = 1; i <= 60; i++) {
      element.style.translate = Math.round(12 * Math.sin(i * Math.PI / 30)) + "px 0";
      const now = await next();
      intervals.push(now - last);
      last = now;
    }
    element.style.translate = previous;
    return { intervals, elapsedMs: intervals.reduce((a, b) => a + b) };
  });
}

const { page, close } = await launch();
try {
  page.setDefaultTimeout(15000);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Performance.enable");
  await page.emulateMedia({ colorScheme: "light", contrast: "no-preference", reducedMotion: "no-preference" });
  const result = { target, software, environment: await page.evaluate(() => ({
    browser: navigator.userAgent, width: innerWidth, height: innerHeight, scale: devicePixelRatio,
    webgl2: !!document.createElement("canvas").getContext("webgl2"),
  })), samples: {} };
  const react = stack === "react";
  const navigate = async hash => {
    await page.evaluate(value => { location.hash = value; }, hash);
  };
  const capture = async name => {
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await delay(800);
    await page.screenshot({ path: resolve(folder, name + ".png") });
  };
  await page.evaluate(instrument);
  for (const mode of ["on", "off", "contrast"]) {
    await navigate(react ? "/settings?category=appearance" : "/settings/appearance");
    const material = page.locator("#surface-material");
    const master = react ? page.locator("#effects-enabled") :
      page.getByRole("switch", { name: /Turn on visual effects|Activer les effets visuels/i }).first();
    await master.waitFor();
    if (!(await master.isChecked())) await master.click();
    if (react) await page.locator("#setting-visual-effects").check();
    await material.selectOption("glass");
    if (mode === "off") await master.click();
    if (mode === "contrast") await page.emulateMedia({ contrast: "more" });
    await navigate("/components?family=glass");
    const stage = page.locator("[data-slot=glass-stage]").first();
    await stage.waitFor();
    const example = page.locator(react ? "[data-app-sidebar]" : ".rail").first();
    await example.scrollIntoViewIfNeeded();
    await capture(mode + "-surface");
    const filter = await example.evaluate(el => getComputedStyle(el).backdropFilter);
    assert.equal(filter !== "none", mode === "on", mode + ": " + filter);
    assert.equal(await page.locator(react ? "[data-visual-wash]" : ".overlay").count(), Number(mode === "on"));
    const motion = await move(example);
    await stage.scrollIntoViewIfNeeded();
    await stage.screenshot({ path: resolve(folder, mode + "-glass.png") });
    const renderer = await stage.getAttribute("data-glass");
    const width = await stage.locator(":scope > canvas").evaluate(canvas => canvas.width);
    if (mode !== "on") {
      assert.equal(renderer, "css");
      assert.equal(width, 1);
    } else {
      assert(["css", "ready"].includes(renderer), String(renderer));
      if (!result.environment.webgl2) assert.equal(renderer, "css");
    }
    const visible = await probe(page, cdp);
    await page.locator("[data-slot=glass-stage]").evaluateAll(nodes => {
      for (const node of nodes) node.style.display = "none";
    });
    const hidden = await probe(page, cdp);
    const frameMs = summary(motion.intervals);
    result.samples[mode] = { filter, renderer, width, motion, frameMs, visible, hidden };
    await writeFile(resolve(folder, "metrics.json"), JSON.stringify(result, null, 2) + "\n");
    console.log(target, mode, filter, renderer, frameMs, visible.taskMsPerSecond, hidden.taskMsPerSecond);
    for (const { windows } of [visible, hidden]) {
      for (const key of ["frames", "copies", "animations"]) {
        if (windows.every(w => w[key] > 0)) {
          console.error("Continuous " + key, windows);
          process.exitCode = 1;
        }
      }
    }
  }
} finally {
  await close();
}
