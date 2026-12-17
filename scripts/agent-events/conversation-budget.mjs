import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { ceiling } from "../bench-interactions/budgets.mjs";
import { summary } from "../bench-interactions/stats.mjs";

function summarize(runs) {
  assert.equal(runs.length, 5, "Run both conversation sizes five times");
  for (const run of runs) {
    assert(run.frames.length && run.frames.every(value => Number.isFinite(value) && value > 0));
    assert(run.firstDisplayMs > 0 && run.totalMs >= run.firstDisplayMs && run.idleTaskMsPerSecond >= 0);
  }
  return {
    // The clock starts when text streaming begins, after any tool or model delay.
    latencyMs: summary(runs.map(run => run.firstDisplayMs)),
    frameMs: summary(runs.flatMap(run => run.frames)),
    responseMs: summary(runs.map(run => run.totalMs)),
    idleTaskMsPerSecond: summary(runs.map(run => run.idleTaskMsPerSecond)),
  };
}

export function compareConversations(data, budget) {
  const rows = [];
  for (const stack of ["react", "vue"]) {
    for (const profile of ["agent", "full"]) {
      const pair = data[stack][profile];
      const baseline = summarize(pair.short);
      const current = summarize(pair.long);
      for (const [metric, values] of Object.entries(current)) {
        for (const [stat, value] of Object.entries(values)) {
          const reference = baseline[metric][stat];
          const margin = ceiling(reference, metric);
          const absolute = budget ? budget.stacks[stack].scenarios.stream[metric][stat] : margin;
          assert(Number.isFinite(absolute) && absolute >= 0, "Invalid stream budget");
          const limit = Math.min(margin, absolute);
          rows.push({ stack, profile, metric, stat, reference, value, limit, pass: value <= limit });
        }
      }
    }
  }
  return rows;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const load = async file => JSON.parse(await readFile(file, "utf8"));
  const reference = process.argv[3] && await load(process.argv[3]);
  const rows = compareConversations(await load(process.argv[2]), reference?.budget ?? reference);
  console.table(rows);
  if (rows.some(row => !row.pass)) process.exitCode = 1;
}
