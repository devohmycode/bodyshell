import assert from "node:assert/strict";
import { scenarios } from "./scenarios.mjs";
import { summary } from "./stats.mjs";

const stacks = ["react", "vue"];
const sources = ["frames", "timers", "animations"];
const limits = {
  // [relative margin, absolute margin in ms or ms/s]
  latencyMs: [0.2, 1000 / 60],
  frameMs: [0.1, 2],
  idleTaskMsPerSecond: [0.25, 3],
  firstDisplayMs: [0.05, 250],
  responseMs: [0.05, 250],
};

export function ceiling(value, metric) {
  const [ratio, floor] = limits[metric];
  return value + Math.max(floor, value * ratio);
}

function measure(samples) {
  assert(
    samples.length && samples.every((n) => Number.isFinite(n) && n >= 0),
    "Invalid timing samples",
  );
  return summary(samples);
}

// Keep samples from different browsers, machines or simulated answers out of a comparison.
function environment(config) {
  return Object.fromEntries(
    [
      "os",
      "cpu",
      "logicalCPUs",
      "node",
      "browser",
      "playwright",
      "contextOptions",
      "answer",
      "chunkChars",
      "chunkIntervalMs",
      "simulatedDelayMs",
    ].map((key) => {
      assert(config[key] != null, "Missing configuration: " + key);
      return [key, config[key]];
    }),
  );
}

function readScenarios(app) {
  const results = {};
  for (const key of scenarios) {
    const runs = app.scenarios[key]?.runs;
    assert.equal(runs?.length, 5, "Expected five passes for " + key);
    const values = {
      latencyMs: measure(runs.map((r) => r.latencyMs)),
      frameMs: measure(
        runs.flatMap((r) => {
          assert(r.frames?.length && r.frames.every((n) => n > 0), "Missing frame samples");
          return r.frames;
        }),
      ),
      idleTaskMsPerSecond: measure(runs.map((r) => r.idleTaskMsPerSecond)),
    };
    if (key === "stream") {
      values.firstDisplayMs = measure(runs.map((r) => r.firstDisplayMs));
      values.responseMs = measure(runs.map((r) => r.responseMs));
    }
    results[key] = values;
  }
  return results;
}

function readIdle(app, profile) {
  const idle = {};
  for (const key of profile === "full" ? ["home", ...scenarios] : ["home"]) {
    const windows = app.idle[key];
    assert.equal(windows?.length, 5, "Expected five idle windows for " + key);
    for (const w of windows) {
      assert(
        sources.every((s) => Number.isSafeInteger(w[s]) && w[s] >= 0),
        "Invalid idle counters",
      );
    }
    idle[key] = {
      taskMs: measure(windows.map((w) => w.taskMs)).median,
      continuous: sources.filter((s) => windows.every((w) => w[s] > 0)),
    };
  }
  return idle;
}

function measurements(metrics, profiles) {
  assert.equal(metrics.config.mode, "Vite production, full");
  assert.equal(metrics.config.passes, 5);
  assert.equal(metrics.config.idleMs, 1000);
  assert.equal(profiles.config.mode, "Vite production, profiles");
  assert.equal(profiles.config.idleMs, 5000);
  const config = environment(metrics.config);
  assert.deepEqual(
    config,
    environment(profiles.config),
    "Profile and timing configurations differ",
  );
  const results = {};
  for (const stack of stacks) {
    const app = metrics.stacks[stack];
    const { full, minimal } = profiles.stacks[stack];
    for (const build of [full, minimal]) {
      assert(Number.isSafeInteger(build.bytes) && build.bytes > 0, "Invalid build size");
      assert.equal(build.slug, app.slug, "Project names differ");
      assert.equal(build.commit, app.commit, "Source revisions differ within one measurement");
    }
    assert.equal(full.bytes, app.bytes, "Production build changed between measurements");
    const inventory = {};
    for (const key of ["modules", "dependencies", "sources"]) {
      assert(Array.isArray(minimal[key]) && minimal[key].length, "Missing minimal " + key);
      inventory[key] = [...minimal[key]];
    }
    results[stack] = {
      slug: app.slug,
      inventory,
      bytes: { minimal: minimal.bytes, full: full.bytes, optional: full.bytes - minimal.bytes },
      scenarios: readScenarios(app),
      idle: { minimal: readIdle(minimal, "minimal"), full: readIdle(full, "full") },
    };
  }
  return { version: 1, config, stacks: results };
}

export function calibrate(metrics, profiles) {
  const budget = measurements(metrics, profiles);
  for (const stack of Object.values(budget.stacks)) {
    for (const key of ["full", "optional"]) stack.bytes[key] = Math.floor(stack.bytes[key] * 1.02);
    for (const scenario of Object.values(stack.scenarios)) {
      for (const [metric, stats] of Object.entries(scenario)) {
        for (const key of ["median", "p95"]) stats[key] = ceiling(stats[key], metric);
      }
    }
    for (const profile of Object.values(stack.idle)) {
      for (const page of Object.values(profile))
        page.taskMs = ceiling(page.taskMs, "idleTaskMsPerSecond");
    }
  }
  return budget;
}

export function compare(budget, metrics, profiles) {
  const current = measurements(metrics, profiles);
  assert.equal(budget.version, current.version, "Unsupported budget version");
  assert.deepEqual(budget.config, current.config, "Baseline and candidate configurations differ");
  const failures = [];
  const activity = [];
  function check(name, actual, limit) {
    assert(Number.isFinite(limit), "Missing budget for " + name);
    if (actual > limit) failures.push(name + ": " + actual.toFixed(3) + " > " + limit.toFixed(3));
  }
  for (const stack of stacks) {
    const ref = budget.stacks[stack],
      value = current.stacks[stack];
    assert.equal(ref.slug, value.slug, "Project name differs from baseline");
    for (const [key, list] of Object.entries(value.inventory)) {
      for (const name of list) {
        if (!ref.inventory[key].includes(name))
          failures.push(stack + ".minimal." + key + " added " + name);
      }
    }
    for (const [part, size] of Object.entries(value.bytes))
      check(stack + "." + part + ".bytes", size, ref.bytes[part]);
    for (const [name, scenario] of Object.entries(value.scenarios)) {
      for (const [metric, stats] of Object.entries(scenario)) {
        for (const key of ["median", "p95"]) {
          check([stack, name, metric, key].join("."), stats[key], ref.scenarios[name][metric][key]);
        }
      }
    }
    for (const [profile, pages] of Object.entries(value.idle)) {
      for (const [key, page] of Object.entries(pages)) {
        const label = [stack, profile, key].join(".");
        const baseline = ref.idle[profile][key];
        check(label + ".idleTaskMsPerSecond", page.taskMs, baseline.taskMs);
        for (const source of page.continuous) {
          const message = label + " continuous " + source;
          activity.push(message);
          if (!baseline.continuous.includes(source)) failures.push(message);
        }
      }
    }
  }
  return { activity, failures };
}
