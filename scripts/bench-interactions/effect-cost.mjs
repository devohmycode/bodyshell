import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { summary } from "./stats.mjs";

export function effectCost({ target, software, environment, samples }) {
  const rows = [];
  for (const mode of ["off", "on", "contrast"]) {
    const sample = samples[mode];
    assert(sample, "Missing " + mode + " run for " + target);
    assert.equal(sample.motion.intervals.length, 60);
    assert.equal(sample.filter !== "none", mode === "on");
    if (mode !== "on" || !environment.webgl2) assert.equal(sample.renderer, "css");
    const row = { target, software, mode, renderer: sample.renderer, frameP95: summary(sample.motion.intervals).p95 };
    for (const state of ["visible", "hidden"]) {
      const { windows } = sample[state];
      assert.equal(windows.length, 5);
      for (const key of ["frames", "copies", "animations"]) {
        assert(windows.some(w => w[key] === 0), [target, mode, state, "continuous", key].join(" "));
      }
      row[state] = summary(windows.map(w => w.taskMs)).median;
    }
    const reference = rows[0] ?? row;
    rows.push({ ...row, frameDelta: row.frameP95 - reference.frameP95, idleDelta: row.visible - reference.visible });
  }
  return rows;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rows = [];
  for (const folder of process.argv.slice(2)) {
    const file = await readFile(join(folder, "metrics.json"), "utf8");
    rows.push(...effectCost(JSON.parse(file)));
  }
  assert(rows.length, "Pass one or more run directories");
  console.table(rows.map(row => Object.fromEntries(Object.entries(row).map(([key, value]) =>
    [key, typeof value === "number" ? +value.toFixed(2) : value]))));
}
