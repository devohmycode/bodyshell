import assert from "node:assert/strict";
import test from "node:test";
import { effectCost } from "./effect-cost.mjs";

function run() {
  const probe = () => ({ windows: Array.from({ length: 5 }, () => ({ frames: 0, copies: 0, animations: 0, taskMs: 1 })) });
  const scene = () => ({
    filter: "none", renderer: "css", visible: probe(), hidden: probe(), motion: { intervals: Array(60).fill(16) },
  });
  return { target: "vue", software: false, environment: { webgl2: true },
    samples: { on: { ...scene(), filter: "blur(24px)", renderer: "ready" }, off: scene(), contrast: scene() } };
}

test("cost is relative to the same runtime with effects switched off", () => {
  const data = run();
  data.samples.on.motion.intervals.fill(19);
  data.samples.on.visible.windows[0].frames = 1;
  assert.equal(effectCost(data)[1].frameDelta, 3);
  data.samples.contrast.renderer = "ready";
  assert.throws(() => effectCost(data));
});

test("persistent drawing is detected even with the whole stage hidden", () => {
  for (const key of ["frames", "copies", "animations"]) {
    const data = run();
    for (const window of data.samples.on.hidden.windows) window[key] = 1;
    assert.throws(() => effectCost(data), /hidden continuous/);
  }
});
