import assert from "node:assert/strict";
import { readdir, readFile, stat, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import os from "node:os";
import { join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { answer, prepare, scenarios, withLongAnswer } from "./scenarios.mjs";
import { summary } from "./stats.mjs";
import { inspectProfile } from "./profiles.mjs";

const [root, output, mode] = process.argv.slice(2);
if (!root || !output || (mode && !["--smoke", "--profiles"].includes(mode))) {
  throw new Error(
    "Usage: node scripts/bench-interactions/run.mjs <projects> <output.json> [--smoke|--profiles]",
  );
}
const smoke = mode === "--smoke";
const passes = smoke ? 1 : 5;
const contextOptions = {
  viewport: { width: 1440, height: 900 },
  locale: "en-US",
  colorScheme: "light",
  reducedMotion: "no-preference",
  deviceScaleFactor: 1,
  serviceWorkers: "block",
};

async function project(stack, profile = "full") {
  const folder = resolve(root, profile === "full" ? "." : "minimal", stack);
  const manifest = JSON.parse(await readFile(join(folder, "bodyshell.json"), "utf8"));
  assert.equal(manifest.profile, profile);
  assert.equal(manifest.template, stack);
  const dist = join(folder, "dist");
  const assets = new Map();
  let bytes = 0;
  for (const file of await readdir(dist, { recursive: true })) {
    const path = join(dist, file);
    const info = await stat(path);
    if (!info.isFile()) continue;
    assets.set("/" + file.replaceAll("\\", "/"), path);
    bytes += info.size;
  }
  assert(assets.has("/index.html"), "Missing build in " + dist);
  // Only serve files included in this production build. No listening socket.
  const serve = async (route, scenario) => {
    const url = new URL(route.request().url());
    const path = assets.get(
      url.pathname === "/" ? "/index.html" : decodeURIComponent(url.pathname),
    );
    if (url.origin !== "http://localhost" || !path) return route.abort();
    if (scenario === "stream" && path.endsWith(".js")) {
      const body = withLongAnswer(await readFile(path, "utf8"));
      return route.fulfill({ contentType: "application/javascript", body });
    }
    return route.fulfill({ path });
  };
  return { folder, manifest, serve, bytes, commit: manifest.commit, slug: manifest.names.slug };
}

async function idle(page, duration) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Performance.enable");
  const snapshot = async () => {
    const { metrics } = await cdp.send("Performance.getMetrics");
    return Object.fromEntries(metrics.map(({ name, value }) => [name, value]));
  };
  const before = await snapshot();
  await delay(duration);
  const after = await snapshot();
  await cdp.detach();
  return (1000 * (after.TaskDuration - before.TaskDuration)) / (after.Timestamp - before.Timestamp);
}

async function sample(browser, stack, scenario, serve, slug) {
  const context = await browser.newContext(contextOptions);
  try {
    // Vue defaults to dark. Start both galleries in light mode.
    if (stack === "vue")
      await context.addInitScript((key) => {
        localStorage.setItem(key, JSON.stringify({ theme: "light" }));
      }, slug + ".appearance");
    const page = await context.newPage();
    page.setDefaultTimeout(7000);
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.route("**/*", (route) => serve(route, scenario));
    const trigger = await prepare(page, stack, scenario);
    await delay(400);
    const idleTaskMsPerSecond = await idle(page, smoke ? 100 : 1000);
    const { frames, ...result } = await trigger();
    assert.deepEqual(errors, []);
    assert(
      frames.length > 0 && frames.every((n) => n > 0),
      `Invalid frame intervals in ${stack}/${scenario}: ${frames.filter((n) => !(n > 0))}`,
    );
    if (scenario === "stream") {
      assert(result.firstDisplayMs > result.latencyMs && result.responseMs > result.firstDisplayMs);
    }
    return { ...result, idleTaskMsPerSecond, frameMs: summary(frames), frames };
  } finally {
    await context.close();
  }
}

const requireFromApp = createRequire(resolve(root, "react", "package.json"));
const { chromium } = requireFromApp("@playwright/test");
const browser = await chromium.launch();
try {
  const data = {
    config: {
      startedAt: new Date().toISOString(),
      mode: "Vite production, full",
      passes,
      os: [os.platform(), os.release(), os.arch()].join(" "),
      cpu: os.cpus()[0].model,
      logicalCPUs: os.cpus().length,
      ramBytes: os.totalmem(),
      node: process.version,
      browser: browser.version(),
      playwright: requireFromApp("@playwright/test/package.json").version,
      contextOptions,
      idleMs: smoke ? 100 : 1000,
      answer,
      chunkChars: 4,
      chunkIntervalMs: 40,
      simulatedDelayMs: 3800,
    },
    stacks: {},
  };
  if (mode === "--profiles") {
    data.config.mode = "Vite production, profiles";
    data.config.passes = 1;
    data.config.idleMs = 5000;
    for (const stack of ["react", "vue"]) {
      data.stacks[stack] = {};
      for (const profile of ["minimal", "full"]) {
        const app = await project(stack, profile);
        data.stacks[stack][profile] = await inspectProfile(browser, contextOptions, app);
      }
    }
  } else {
    const projects = {};
    for (const stack of ["react", "vue"]) {
      const { serve, bytes, commit, slug } = await project(stack);
      data.stacks[stack] = { bytes, commit, slug, scenarios: {} };
      projects[stack] = serve;
    }
    for (const scenario of scenarios) {
      for (let pass = 0; pass < passes; pass++) {
        for (const stack of pass % 2 ? ["vue", "react"] : ["react", "vue"]) {
          console.error(stack, scenario, pass + 1);
          const results = (data.stacks[stack].scenarios[scenario] ??= { runs: [] });
          results.runs.push(
            await sample(browser, stack, scenario, projects[stack], data.stacks[stack].slug),
          );
          if (results.runs.length === passes) {
            for (const key of [
              "latencyMs",
              "responseMs",
              "firstDisplayMs",
              "idleTaskMsPerSecond",
            ]) {
              results[key] = summary(results.runs.map((run) => run[key]));
            }
            results.frameMs = summary(results.runs.flatMap((run) => run.frames));
          }
        }
      }
    }
  }
  data.config.finishedAt = new Date().toISOString();
  await writeFile(output, JSON.stringify(data) + "\n");
} finally {
  await browser.close();
}
