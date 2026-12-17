import assert from "node:assert/strict";
import test from "node:test";
import { compareConversations } from "./conversation-budget.mjs";

function sample() {
  const runs = () => Array.from({ length: 5 }, () => ({
    firstDisplayMs: 25, frames: [16, 17], totalMs: 10240, idleTaskMsPerSecond: 2,
  }));
  const pair = () => ({ short: runs(), long: runs() });
  const stack = () => ({ agent: pair(), full: pair() });
  return { react: stack(), vue: stack() };
}

test("all four generated conversations use the same timing margins", () => {
  const data = sample();
  const results = compareConversations(data);
  assert.equal(results.length, 32);
  assert(results.every(row => row.pass));
  data.vue.agent.long[4].firstDisplayMs = 50;
  data.react.full.long[0].frames = [22];
  data.vue.full.long[3].totalMs += 600;
  data.react.agent.long[1].idleTaskMsPerSecond = 6;
  assert.deepEqual(compareConversations(data).filter(row => !row.pass).map(row => [row.metric, row.stat]), [
    ["idleTaskMsPerSecond", "p95"], ["frameMs", "p95"], ["latencyMs", "p95"], ["responseMs", "p95"],
  ]);
});

test("incomplete or invalid runs cannot pass", () => {
  const data = sample();
  data.vue.full.short.pop();
  assert.throws(() => compareConversations(data));
  data.vue.full.short = sample().vue.full.short;
  data.react.agent.long[0].frames = [];
  assert.throws(() => compareConversations(data), assert.AssertionError);
});

test("a slow short conversation cannot weaken the supplied stream limits", () => {
  const data = sample();
  const stream = Object.fromEntries(["latencyMs", "responseMs", "frameMs", "idleTaskMsPerSecond"]
    .map(metric => [metric, { median: 20000, p95: 20000 }]));
  stream.frameMs.p95 = 16;
  const stack = { scenarios: { stream } };
  const failures = compareConversations(data, { stacks: { react: stack, vue: stack } }).filter(row => !row.pass);
  assert.equal(failures.length, 4);
  assert(failures.every(row => row.metric === "frameMs" && row.stat === "p95"));
});
