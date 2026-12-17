// A local simulation. Only the text after the checkpoint can be generated again.
// The completed call lives on the checkpoint, never in the work of a new run.
export interface ReplyCheckpoint {
  readonly callId: string;
  readonly result: string;
  readonly original: readonly string[];
  readonly alternative: readonly string[];
}

type Branch = "original" | "alternative";
interface Attempt {
  readonly id: number;
  readonly branch: Branch;
  readonly fromRunId?: number;
  readonly status: "stopped" | "running" | "done";
  readonly cursor: number;
}

export function startHistory(messageIds: readonly string[]) {
  const first: Attempt = { id: 1, branch: "original", status: "stopped", cursor: 1 };
  return {
    attempts: [first],
    pending: [...new Set(messageIds)],
    sent: [] as { id: string; branch: Branch }[],
  };
}

type History = ReturnType<typeof startHistory>;
type Action =
  | { type: "restore" }
  | { type: "resume" | "stop"; runId: number }
  | { type: "next"; runId: number; cursor: number; length: number }
  | { type: "remove" | "send"; id: string; branch: Branch };

export function branchesOf({ attempts }: History) {
  const latest = new Map<Branch, Attempt>();
  for (const run of attempts) latest.set(run.branch, run);
  return [...latest.values()];
}

export function updateHistory(history: History, action: Action): History {
  const { attempts, pending, sent } = history;
  const pause = () => attempts.map((run): Attempt => (run.status === "running" ? { ...run, status: "stopped" } : run));
  if (action.type === "restore") {
    if (attempts.some((run) => run.branch === "alternative")) return history;
    const next: Attempt = { id: attempts.length + 1, branch: "alternative", status: "running", cursor: 1 };
    return { ...history, attempts: [...pause(), next] };
  }
  if ("id" in action) {
    if (!pending.includes(action.id)) return history;
    return {
      ...history,
      pending: pending.filter((id) => id !== action.id),
      sent: action.type === "send" ? [...sent, { id: action.id, branch: action.branch }] : sent,
    };
  }
  // Old timers, double activation and requests from a superseded run have no effect.
  const current = branchesOf(history).find((run) => run.id === action.runId);
  if (!current) return history;
  if (action.type === "resume") {
    if (current.status !== "stopped") return history;
    const next: Attempt = { ...current, id: attempts.length + 1, fromRunId: current.id, status: "running" };
    return { ...history, attempts: [...pause(), next] };
  }
  if (current.status !== "running") return history;
  if (action.type === "stop") return { ...history, attempts: pause() };
  if (action.type !== "next" || action.cursor !== current.cursor) return history;
  const cursor = Math.min(current.cursor + 1, action.length);
  const done = cursor === action.length;
  const next: Attempt = { ...current, cursor, status: done ? "done" : "running" };
  // Commit delivery and consumption in one transition. Branching never clones the queue.
  return {
    attempts: attempts.map((run) => (run.id === current.id ? next : run)),
    pending: done ? [] : pending,
    sent: done ? [...sent, ...pending.map((id) => ({ id, branch: current.branch }))] : sent,
  };
}
