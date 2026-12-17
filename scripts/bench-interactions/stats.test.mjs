import assert from "node:assert/strict";
import test from "node:test";
import { summary } from "./stats.mjs";

test("five passes use the numeric median and the slowest sample as p95", () => {
  const samples = Object.freeze([12, 0, 3.125, 3.125, 2]);
  assert.deepEqual(summary(samples), { median: 3.125, p95: 12 });
});

test("an even sample count averages the middle pair and uses nearest rank for p95", () => {
  const samples = Array.from({ length: 20 }, (_, i) => 20 - i);
  assert.deepEqual(summary(samples), { median: 10.5, p95: 19 });
});

test("a single sample remains unchanged", () => {
  assert.deepEqual(summary([0.125]), { median: 0.125, p95: 0.125 });
});

test("missing or non-finite timings cannot silently skew the results", () => {
  assert.throws(() => summary([]));
  for (const bad of [NaN, Infinity, -Infinity, null, undefined, "5"]) {
    assert.throws(() => summary([1, bad, 3]));
  }
});
