// Compare the cost of the same gesture with and without motion in production.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { summary } from "./stats.mjs";

const root = process.argv[2];
if (!root) throw new Error("Usage: node scripts/bench-interactions/motion.mjs <projects>");
const { chromium } = createRequire(resolve(root, "react/package.json"))("playwright");
const browser = await chromium.launch();

async function sample(page, reduced) {
  await page.emulateMedia({ reducedMotion: reduced ? "reduce" : "no-preference" });
  await page.waitForFunction(mode => document.documentElement.dataset.motion === mode, reduced ? "reduced" : "full");
  return page.evaluate(async () => {
    const button = document.querySelector('button[aria-label="Toggle preview"]') ??
      [...document.querySelectorAll("button")].find(el => el.textContent.trim() === "Toggle preview");
    const bars = [...document.querySelectorAll("[data-preview]")];
    const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
    await frame();
    const start = performance.now();
    button.click();
    let last = await frame();
    const latency = performance.now() - start;
    const count = () => bars.reduce((n, bar) => n + bar.getAnimations().length, 0);
    const started = count();
    const frames = [];
    for (let i = 0; i < 30; i++) {
      const now = await frame();
      if (now > last) frames.push(now - last);
      last = now;
    }
    const shown = button.getAttribute("aria-pressed") === "true";
    return { latency, frames, started, active: count(), shown, opacity: bars.map(el => Number(getComputedStyle(el).opacity)) };
  });
}

try {
  console.log("Chromium", browser.version());
  for (const stack of ["react", "vue"]) {
    const folder = resolve(root, stack);
    const { preview } = await import(pathToFileURL(resolve(folder, "node_modules/vite/dist/node/index.js")));
    const host = await preview({ root: folder, configFile: false, preview: { host: "127.0.0.1", port: 0 } });
    try {
      const page = await browser.newPage({ locale: "en-US", viewport: { width: 1440, height: 900 } });
      const family = stack === "react" ? "interface" : "controls";
      await page.goto("http://127.0.0.1:" + host.httpServer.address().port + "/#/components?family=" + family);
      const button = page.getByRole("button", { name: "Toggle preview", exact: true });
      await button.scrollIntoViewIfNeeded();
      await button.focus();
      const instant = [], moving = [];
      // Twenty samples per mode distinguish the nearest-rank p95 from the maximum.
      for (let i = 0; i < 20; i++) {
        for (const reduced of i % 2 ? [true, false] : [false, true]) {
          const run = await sample(page, reduced);
          assert.equal(run.active, 0);
          assert.deepEqual(run.opacity, Array(3).fill(Number(run.shown)));
          if (reduced) assert.equal(run.started, 0);
          (reduced ? instant : moving).push(run);
        }
      }
      assert(moving.some(run => run.started === 2));
      await page.close();
      for (const [metric, ratio, floor] of [["latency", .2, 1000 / 60], ["frames", .1, 2]]) {
        const baseline = summary(instant.flatMap(run => run[metric]));
        const current = summary(moving.flatMap(run => run[metric]));
        for (const key of ["median", "p95"]) {
          const limit = baseline[key] + Math.max(floor, baseline[key] * ratio);
          console.log(stack, metric, key, current[key], "ms, limit", limit);
          if (current[key] > limit) process.exitCode = 1;
        }
      }
    } finally {
      await host.close();
    }
  }
} finally {
  await browser.close();
}
