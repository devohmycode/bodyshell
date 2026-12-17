// Runs and calls are ordered by first appearance. IDs are local to their parent.
const active = (item) => item.state === "running" || item.state === "waiting";
const nonempty = (value) => typeof value === "string" && value.trim().length > 0;

// A pending approval never ran. A running call may still finish outside, so it awaits its result.
function finish(run, state, message) {
  const calls = run.calls.map((call) => {
    if (call.state === "running") return { ...call, state: "cancelled", interrupted: true };
    return call.state === "waiting" ? { ...call, state: "cancelled" } : call;
  });
  return { ...run, state, calls, ...(message === undefined ? {} : { message }) };
}

// Store a result once on a call that `open` accepts, or return undefined.
function withResult(calls, { callId, state, result }, open) {
  const index = calls.findIndex((call) => call.callId === callId);
  if (index < 0 || !open(calls[index]) || typeof result !== "string") return undefined;
  if (!["done", "failed", "cancelled"].includes(state)) return undefined;
  return calls.with(index, { ...calls[index], state, result });
}

const interrupted = (call) => call.interrupted === true && call.result === undefined;

// A closed run accepts only the result of a call it interrupted. The run itself stays closed.
function settleLate(run, event) {
  const calls = event.type === "tool-end" ? withResult(run.calls, event, interrupted) : undefined;
  return calls ? { ...run, calls } : run;
}

function updateCall(run, event) {
  const { callId, type, name, target, risk, decision } = event;
  if (!nonempty(callId)) return run;
  const index = run.calls.findIndex((call) => call.callId === callId);
  const call = run.calls[index];
  let calls;
  if (type === "approval" || type === "tool-start") {
    if (call || run.state === "waiting" || !nonempty(name) || !nonempty(target)) return run;
    const tool = { callId, name, target };
    if (type === "approval") {
      if (!["low", "medium", "high"].includes(risk)) return run;
      return {
        ...run,
        state: "waiting",
        calls: [...run.calls, { ...tool, state: "waiting", risk }],
      };
    }
    calls = [...run.calls, { ...tool, state: "running" }];
  } else if (type === "answer") {
    if (call?.state !== "waiting" || !["once", "always", "deny", "expired"].includes(decision))
      return run;
    const refused = decision === "deny" || decision === "expired";
    calls = run.calls.with(index, { ...call, decision, state: refused ? "cancelled" : "running" });
    if (refused) return finish({ ...run, calls }, "stopped");
  } else {
    calls = withResult(run.calls, event, (item) => item.state === "running");
    if (!calls) return run;
  }
  return { ...run, calls, state: calls.some((c) => c.state === "waiting") ? "waiting" : "running" };
}

function advance(run, event) {
  switch (event.type) {
    case "approval":
    case "answer":
    case "tool-start":
    case "tool-end":
      return updateCall(run, event);
    case "progress": {
      const { completed, total } = event;
      if (
        run.state === "waiting" ||
        !Number.isSafeInteger(completed) ||
        !Number.isSafeInteger(total)
      )
        return run;
      if (total < 1 || completed < 0 || completed > total) return run;
      if (run.progress && (total !== run.progress.total || completed <= run.progress.completed))
        return run;
      return { ...run, progress: { completed, total } };
    }
    case "text":
      if (run.state === "waiting" || typeof event.piece !== "string" || !event.piece) return run;
      return { ...run, text: run.text + event.piece };
    case "done":
      return run.calls.some(active) ? run : { ...run, state: "done" };
    case "stopped":
      return finish(run, "stopped");
    case "error":
      return nonempty(event.message) ? finish(run, "failed", event.message) : run;
    default:
      return run;
  }
}

/** Apply one observation without clocks, side effects or mutation. Ignored events preserve identity. */
export function applyEvent(runs, event) {
  if (!event || typeof event !== "object") return runs;
  const { conversationId, branchId, runId, seq, type, fromRunId } = event;
  if (![conversationId, branchId, runId].every(nonempty) || !Number.isSafeInteger(seq) || seq < 1)
    return runs;
  const matches = (run) => run.conversationId === conversationId && run.branchId === branchId;
  const index = runs.findIndex((run) => matches(run) && run.runId === runId);
  if (index < 0) {
    if (seq !== 1 || (type !== "start" && type !== "resume")) return runs;
    const run = { conversationId, branchId, runId, seq, state: "running", text: "", calls: [] };
    if (type === "resume") {
      const previous = runs.find((item) => matches(item) && item.runId === fromRunId);
      if (!previous || !["stopped", "failed"].includes(previous.state)) return runs;
      run.fromRunId = fromRunId;
    }
    return [...runs, run];
  }
  const run = runs[index];
  // Never skip an unseen event. It may have paused or stopped the run.
  if (seq !== run.seq + 1) return runs;
  const next = active(run) ? advance(run, event) : settleLate(run, event);
  return next === run ? runs : runs.with(index, { ...next, seq });
}

/** Continue from an earlier snapshot or replay the complete stream from an empty history. */
export function replay(events, runs = []) {
  return events.reduce(applyEvent, runs);
}
