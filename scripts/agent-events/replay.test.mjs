import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { applyEvent, replay } from "./replay.mjs";

const demo = JSON.parse(readFileSync(new URL("./demo.json", import.meta.url), "utf8"));
const at = (seq, type, fields) => ({
  conversationId: "c",
  branchId: "b",
  runId: "r",
  seq,
  type,
  ...fields,
});
const start = at(1, "start");
const read = at(2, "tool-start", { callId: "read", name: "read_file", target: "src/settings.rs" });
const ask = at(3, "approval", {
  callId: "edit",
  name: "edit_file",
  target: "src/settings.rs",
  risk: "low",
});
const answer = (seq, decision) => at(seq, "answer", { callId: "edit", decision });
const finish = (seq, callId) => at(seq, "tool-end", { callId, state: "done", result: "ok" });

test("every demo event contributes once, including when a prefix or the entire log is delivered twice", () => {
  const expected = replay(demo);
  let state = [];
  for (const [i, event] of demo.entries()) {
    const snapshot = structuredClone(state);
    const next = applyEvent(state, Object.freeze(event));
    assert.notEqual(next, state, "ignored event at index " + i);
    assert.deepEqual(state, snapshot);
    assert.equal(applyEvent(next, event), next);
    assert.equal(replay(demo.slice(0, i + 1), next), next);
    assert.deepEqual(replay(demo.slice(i + 1), structuredClone(next)), expected);
    state = next;
  }
  assert.deepEqual(replay(demo), expected);
  assert.deepEqual(replay([...demo, ...demo]), expected);
});

test("branches keep their own decisions, retries preserve past attempts and never repeat the edit", () => {
  const history = replay(demo);
  const [preview, main, retry, last] = history;
  assert.deepEqual(
    history.map((r) => r.state),
    ["stopped", "failed", "stopped", "done"],
  );
  assert.equal(preview.calls.at(-1).decision, "deny");
  assert.equal(preview.calls.at(-1).state, "cancelled");
  assert.equal(main.calls[2].decision, "once");
  assert.equal(main.calls[2].state, "done");
  assert.equal(main.calls[3].state, "failed");
  assert.equal(main.message, "The tests could not start.");
  assert.equal(retry.fromRunId, main.runId);
  assert.equal(retry.calls[0].state, "cancelled");
  assert.equal(last.fromRunId, retry.runId);
  assert.equal(last.calls[0].result, "12 passed, 0 failed.");
  assert.deepEqual(last.progress, { completed: 3, total: 3 });
  assert.equal(last.text, "Settings.theme is now a Theme. All 12 tests passed.");
  assert.equal(
    history.flatMap((r) => r.calls).filter((c) => c.name === "edit_file" && c.state === "done")
      .length,
    1,
  );
});

test("unrelated calls may finish during an approval, but only one decision authorizes the target", () => {
  const waiting = replay([start, read, ask, finish(4, "read")]);
  assert.equal(waiting[0].state, "waiting");
  assert.equal(waiting[0].calls[0].state, "done");
  assert.equal(applyEvent(waiting, answer(2, "once")), waiting);
  assert.equal(applyEvent(waiting, finish(5, "edit")), waiting);
  assert.equal(applyEvent(waiting, at(5, "done")), waiting);
  const allowed = applyEvent(waiting, answer(5, "once"));
  assert.equal(allowed[0].state, "running");
  assert.equal(applyEvent(allowed, answer(6, "deny")), allowed);
  const complete = applyEvent(allowed, finish(6, "edit"));
  for (const event of [
    { ...ask, seq: 7 },
    { ...read, seq: 7 },
    finish(7, "edit"),
    answer(7, "always"),
  ]) {
    assert.equal(applyEvent(complete, event), complete);
  }
});

test("late approvals and text cannot revive closed operations", () => {
  for (const ending of [
    at(4, "stopped"),
    at(4, "error", { message: "lost" }),
    answer(4, "deny"),
    answer(4, "expired"),
  ]) {
    const ended = replay([start, read, ask, ending]);
    assert.deepEqual(
      ended[0].calls.map((c) => c.state),
      ["cancelled", "cancelled"],
    );
    assert.equal(ended[0].calls[1].decision, ending.decision);
    for (const event of [
      answer(5, "once"),
      finish(5, "edit"),
      { ...read, seq: 5 },
      at(5, "text", { piece: "late" }),
      at(5, "done"),
      at(5, "error", { message: "late" }),
    ]) {
      assert.equal(applyEvent(ended, event), ended);
    }
  }
  const done = replay([start, at(2, "done")]);
  assert.equal(applyEvent(done, { ...read, seq: 3 }), done);
  assert.equal(applyEvent(done, at(4, "error", { message: "late" })), done);
});

test("a call interrupted by the end of its run still records its result, once", () => {
  for (const ending of [at(4, "stopped"), at(4, "error", { message: "lost" }), answer(4, "deny")]) {
    const ended = replay([start, read, ask, ending]);
    const [running, approval] = ended[0].calls;
    assert.equal(running.interrupted, true);
    assert.equal(approval.interrupted, undefined);
    assert.equal(applyEvent(ended, finish(6, "read")), ended);
    const late = applyEvent(ended, { ...finish(5, "read"), state: "failed", result: "Disk full." });
    assert.equal(late[0].state, ended[0].state);
    assert.equal(late[0].message, ended[0].message);
    assert.equal(late[0].seq, 5);
    assert.deepEqual(late[0].calls[0], { ...running, state: "failed", result: "Disk full." });
    assert.equal(late[0].calls[1], approval);
    assert.equal(applyEvent(late, finish(6, "read")), late);
    assert.equal(applyEvent(late, at(6, "done")), late);
  }
  const cancelled = applyEvent(replay([start, read, at(3, "stopped")]), {
    ...finish(4, "read"),
    state: "cancelled",
    result: "Interrupted.",
  });
  assert.equal(cancelled[0].calls[0].result, "Interrupted.");
  assert.equal(applyEvent(cancelled, finish(5, "read")), cancelled);
  const settled = replay([start, read, finish(3, "read"), at(4, "stopped")]);
  assert.equal(settled[0].calls[0].interrupted, undefined);
  assert.equal(applyEvent(settled, { ...finish(5, "read"), result: "again" }), settled);
});

test("identical IDs in another conversation or branch never affect the original run", () => {
  const other = { ...start, conversationId: "other" };
  const history = replay([
    start,
    other,
    read,
    { ...read, conversationId: "other" },
    finish(3, "read"),
  ]);
  assert.equal(history[0].calls[0].state, "done");
  assert.equal(history[1].calls[0].state, "running");
  const resume = at(1, "resume", { runId: "next", fromRunId: "r" });
  assert.equal(applyEvent(history, resume), history);
  const stopped = applyEvent(history, at(4, "stopped"));
  assert.equal(applyEvent(stopped, { ...resume, branchId: "fork" }), stopped);
  assert.equal(applyEvent(stopped, { ...resume, conversationId: "other" }), stopped);
  const resumed = applyEvent(stopped, resume);
  assert.equal(resumed[2].fromRunId, "r");
  assert.deepEqual(resumed[2].calls, []);
  assert.equal(applyEvent(resumed, finish(5, "read")), resumed);
});

test("a missing approval blocks later records until the ordered suffix is replayed", () => {
  const initial = replay([start, read]);
  const tail = [answer(4, "once"), finish(5, "edit"), finish(6, "read"), at(7, "done")];
  assert.equal(replay([at(4, "text", { piece: "early" }), ...tail], initial), initial);
  const recovered = replay([ask, ...tail], initial);
  assert.equal(recovered[0].calls[1].decision, "once");
  assert.equal(recovered[0].state, "done");
  assert.equal(recovered[0].text, "");
  const waiting = applyEvent(initial, ask);
  assert.equal(applyEvent(waiting, at(4, "text", { piece: "invalid" })), waiting);
  assert.equal(applyEvent(waiting, at(4, "error", { message: " " })), waiting);
});

test("a premature resume requires redelivery after the predecessor closes", () => {
  const resume = at(1, "resume", { runId: "next", fromRunId: "r" });
  const reply = at(2, "text", { runId: "next", piece: "new" });
  const initial = replay([start]);
  assert.equal(replay([resume, reply], initial), initial);
  const stopped = applyEvent(initial, at(2, "stopped"));
  const recovered = replay([resume, reply], stopped);
  assert.equal(recovered[0], stopped[0]);
  assert.equal(recovered[1].text, "new");
  assert.equal(replay([resume, reply], recovered), recovered);
});

test("ignore malformed IDs, unknown calls, stale fragments and progress moving backwards", () => {
  const history = replay([
    start,
    at(2, "progress", { completed: 0, total: 3 }),
    at(3, "text", { piece: "A" }),
    at(4, "progress", { completed: 2, total: 3 }),
  ]);
  for (const event of [
    null,
    at(1, "start", { runId: "" }),
    at(5, "unknown"),
    at(5, "tool-start", { callId: "bad" }),
    finish(5, "missing"),
    at(2, "text", { piece: "late" }),
    at(4, "text", { piece: "conflict" }),
    at(5, "progress", { completed: 1, total: 3 }),
    at(5, "progress", { completed: 4, total: 3 }),
    at(5, "progress", { completed: 3, total: 4 }),
  ])
    assert.equal(applyEvent(history, event), history);
  assert.equal(applyEvent(history, at(5, "text", { piece: "B" }))[0].text, "AB");
});
