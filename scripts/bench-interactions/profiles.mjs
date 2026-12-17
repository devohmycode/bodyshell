import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { join, relative } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { prepare, scenarios } from "./scenarios.mjs";

// Instrument only the separate idle probe. Timing runs use unmodified browser APIs.
function countCallbacks() {
  const counts = { frames: 0, timers: 0 };
  window.readIdleCounts = () => {
    const animations = document.getAnimations().filter((a) => a.playState === "running").length;
    const snapshot = { ...counts, animations };
    counts.frames = counts.timers = 0;
    return snapshot;
  };
  for (const name of ["requestAnimationFrame", "setInterval", "setTimeout"]) {
    const schedule = window[name];
    window[name] = function (callback, ...args) {
      if (typeof callback !== "function") return schedule(callback, ...args);
      return schedule(
        function (...values) {
          counts[name === "requestAnimationFrame" ? "frames" : "timers"]++;
          return callback.apply(this, values);
        },
        ...args,
      );
    };
  }
}

async function observe(browser, options, app, scenario) {
  const context = await browser.newContext(options);
  try {
    await context.addInitScript(countCallbacks);
    const stack = app.manifest.template;
    if (stack === "vue")
      await context.addInitScript((key) => {
        localStorage.setItem(key, JSON.stringify({ theme: "light" }));
      }, app.slug + ".appearance");
    const page = await context.newPage();
    page.setDefaultTimeout(7000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("**/*", (route) => app.serve(route, scenario));
    if (scenario === "home") {
      await page.goto("http://localhost/");
      await page.locator("main").first().waitFor({ state: "visible" });
      await page.evaluate(() => document.fonts.ready.then(() => true));
    } else {
      await prepare(page, stack, scenario);
    }
    await delay(1000);
    const cdp = await context.newCDPSession(page);
    await cdp.send("Performance.enable");
    const snapshot = async () => {
      const { metrics } = await cdp.send("Performance.getMetrics");
      return Object.fromEntries(metrics.map(({ name, value }) => [name, value]));
    };
    const windows = [];
    await page.evaluate(() => window.readIdleCounts());
    let before = await snapshot();
    for (let i = 0; i < 5; i++) {
      await delay(1000);
      const after = await snapshot();
      const counts = await page.evaluate(() => window.readIdleCounts());
      const taskMs =
        (1000 * (after.TaskDuration - before.TaskDuration)) / (after.Timestamp - before.Timestamp);
      windows.push({ ...counts, taskMs });
      before = after;
    }
    assert.deepEqual(errors, []);
    return windows;
  } finally {
    await context.close();
  }
}

export async function inspectProfile(browser, options, app) {
  const { folder, manifest, bytes, commit, slug } = app;
  const pkg = JSON.parse(await readFile(join(folder, "package.json"), "utf8"));
  const sources = (await readdir(join(folder, "src"), { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isFile())
    .map((entry) =>
      relative(join(folder, "src"), join(entry.parentPath, entry.name)).replaceAll("\\", "/"),
    )
    .sort();
  const idle = {};
  for (const key of manifest.profile === "minimal" ? ["home"] : ["home", ...scenarios]) {
    console.error(manifest.template, manifest.profile, key);
    idle[key] = await observe(browser, options, app, key);
  }
  return {
    bytes,
    commit,
    slug,
    modules: manifest.modules,
    dependencies: Object.keys(pkg.dependencies ?? {}).sort(),
    sources,
    idle,
  };
}
