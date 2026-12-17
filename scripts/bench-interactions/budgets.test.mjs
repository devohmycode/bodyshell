import assert from "node:assert/strict";
import test from "node:test";
import { calibrate, compare } from "./budgets.mjs";
import { scenarios } from "./scenarios.mjs";

function fixture() {
  const config = {
    os: "test",
    cpu: "test",
    logicalCPUs: 4,
    node: "v1",
    browser: "test",
    playwright: "test",
    contextOptions: { locale: "en-US" },
    answer: "text",
    chunkChars: 4,
    chunkIntervalMs: 40,
    simulatedDelayMs: 3800,
  };
  const metrics = {
    config: { ...config, mode: "Vite production, full", passes: 5, idleMs: 1000 },
    stacks: {},
  };
  const profiles = {
    config: { ...config, mode: "Vite production, profiles", passes: 1, idleMs: 5000 },
    stacks: {},
  };
  for (const slug of ["react", "vue"]) {
    const app = { slug, commit: "abc", bytes: 3000, scenarios: {} };
    metrics.stacks[slug] = app;
    for (const name of scenarios) {
      app.scenarios[name] = {
        runs: Array.from({ length: 5 }, () => ({
          latencyMs: 50,
          firstDisplayMs: 3850,
          responseMs: 14000,
          frames: [16, 17],
          idleTaskMsPerSecond: 1,
        })),
      };
    }
    profiles.stacks[slug] = {};
    for (const name of ["minimal", "full"]) {
      const idle = {};
      for (const page of name === "minimal" ? ["home"] : ["home", ...scenarios]) {
        idle[page] = Array.from({ length: 5 }, () => ({
          timers: 0,
          animations: 0,
          frames: 0,
          taskMs: 1,
        }));
      }
      profiles.stacks[slug][name] = {
        slug,
        commit: "abc",
        bytes: name === "minimal" ? 1000 : 3000,
        modules: ["core"],
        dependencies: ["base"],
        sources: ["home.ts"],
        idle,
      };
    }
  }
  return { metrics, profiles, budget: calibrate(metrics, profiles) };
}

test("the unchanged reference passes and a transient idle callback does not flag a loop", () => {
  const { metrics, profiles, budget } = fixture();
  profiles.stacks.vue.minimal.idle.home[0].frames = 2;
  assert.deepEqual(compare(budget, metrics, profiles), { activity: [], failures: [] });
});

test("a single slow run fails p95 without changing the median, even with stale aggregates", () => {
  const { metrics, profiles, budget } = fixture();
  const palette = metrics.stacks.react.scenarios.palette;
  palette.latencyMs = { median: 50, p95: 50 };
  palette.runs[1].latencyMs += 100;
  const { failures } = compare(budget, metrics, profiles);
  assert.equal(failures.length, 1);
  assert.match(failures[0], /^react\.palette\.latencyMs\.p95/);
});

test("all scenarios report timing, cadence and renderer overruns independently", () => {
  const { metrics, profiles, budget } = fixture();
  for (const name of scenarios) {
    for (const run of metrics.stacks.vue.scenarios[name].runs) {
      run.latencyMs = 200;
      run.idleTaskMsPerSecond = 50;
      run.frames = [40, 50];
      run.firstDisplayMs = 5000;
      run.responseMs = 18000;
    }
  }
  const { failures } = compare(budget, metrics, profiles);
  for (const name of scenarios) {
    const keys = ["latencyMs", "idleTaskMsPerSecond", "frameMs"];
    if (name === "stream") keys.push("firstDisplayMs", "responseMs");
    for (const key of keys)
      for (const stat of ["median", "p95"]) {
        assert(failures.some((f) => f.startsWith(["vue", name, key, stat].join("."))));
      }
  }
});

test("new continuous work fails, existing work stays visible and idle load is capped", () => {
  const { metrics, profiles } = fixture();
  const app = profiles.stacks.react;
  for (const w of app.full.idle.stream) w.animations = 1;
  const budget = calibrate(metrics, profiles);
  for (const w of app.minimal.idle.home)
    Object.assign(w, { timers: 2, frames: 60, animations: 1, taskMs: 30 });
  const { activity, failures } = compare(budget, metrics, profiles);
  assert(activity.includes("react.full.stream continuous animations"));
  assert.equal(failures.length, 4);
  for (const k of ["frames", "animations", "timers"])
    assert(failures.includes("react.minimal.home continuous " + k));
  assert(failures.some((f) => f.startsWith("react.minimal.home.idleTaskMsPerSecond")));
});

test("minimal additions cannot hide behind a smaller bundle", () => {
  const { metrics, profiles, budget } = fixture();
  const minimal = profiles.stacks.vue.minimal;
  minimal.modules.push("gallery");
  minimal.dependencies.push("optional");
  minimal.sources.push("gallery.ts");
  minimal.bytes--;
  const { failures } = compare(budget, metrics, profiles);
  for (const key of ["modules", "sources", "dependencies"])
    assert(failures.some((f) => f.startsWith("vue.minimal." + key + " added")));
});

test("minimal, optional and overall size have separate ceilings", () => {
  const { metrics, profiles, budget } = fixture();
  profiles.stacks.react.minimal.bytes++;
  metrics.stacks.vue.bytes = profiles.stacks.vue.full.bytes = 3050;
  const { failures } = compare(budget, metrics, profiles);
  assert.equal(failures.length, 2);
  assert(failures.some((f) => f.startsWith("react.minimal.bytes")));
  assert(failures.some((f) => f.startsWith("vue.optional.bytes")));
  metrics.stacks.vue.bytes = profiles.stacks.vue.full.bytes = 3061;
  assert(compare(budget, metrics, profiles).failures.some((f) => f.startsWith("vue.full.bytes")));
});

test("reject incomplete, non-finite, smoke and incompatible data", () => {
  for (const change of [
    ({ metrics }) => metrics.stacks.react.scenarios.menu.runs.pop(),
    ({ profiles }) => profiles.stacks.vue.full.idle.theme.pop(),
    ({ metrics }) => (metrics.stacks.react.scenarios.menu.runs[0].latencyMs = NaN),
    ({ metrics }) => (metrics.config.passes = 1),
    ({ metrics, profiles }) => (metrics.config.browser = profiles.config.browser = "other"),
    ({ profiles }) => (profiles.stacks.react.full.commit = "another"),
    ({ profiles }) => profiles.stacks.vue.full.bytes++,
  ]) {
    const f = fixture();
    change(f);
    assert.throws(() => compare(f.budget, f.metrics, f.profiles));
  }
});
