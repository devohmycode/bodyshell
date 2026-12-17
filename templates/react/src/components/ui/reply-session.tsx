// A simulated continuation from a saved tool result, with one queue for both replies.
import { type ComponentProps, useEffect, useReducer, useRef, useState } from "react";
import { Button } from "./button.tsx";
import { Checkpoint } from "./checkpoint.tsx";
import { MessageBranches } from "./message-branches.tsx";
import { MessageQueue, type QueuedMessage } from "./message-queue.tsx";
import { ResponseStream } from "./response-stream.tsx";
import { branchesOf, type ReplyCheckpoint, startHistory, updateHistory } from "./lib/reply-history.ts";

interface ReplySessionProps {
  /** Mount a fresh session for a different checkpoint. Each text fragment is one step. */
  readonly checkpoint: ReplyCheckpoint;
  /** One entry per message ID. The initial order determines the delivery order. */
  readonly messages: readonly QueuedMessage[];
  readonly labels: {
    readonly checkpoint: ComponentProps<typeof Checkpoint>["labels"];
    readonly queue: ComponentProps<typeof MessageQueue>["labels"];
    readonly branches: ComponentProps<typeof MessageBranches>["labels"];
    readonly saved: string;
    readonly original: string;
    readonly alternative: string;
    readonly resume: string;
    readonly stop: string;
    readonly compare: string;
    readonly stopped: string;
    readonly done: string;
    readonly running: string;
    readonly sent: string;
  };
}

function ReplySession({ checkpoint, messages, labels }: ReplySessionProps) {
  const [history, dispatch] = useReducer(updateHistory, messages, (items) =>
    startHistory(items.map((item) => item.id)),
  );
  const [index, select] = useState(0);
  const [compare, setCompare] = useState(false);
  const branches = branchesOf(history);
  const selected = branches[index] ?? branches[0]!;
  const { branch, id: runId, status, cursor } = selected;
  const length = checkpoint[branch].length;
  const byId = new Map(messages.map((item) => [item.id, item]));
  const pending = history.pending.flatMap((id) => byId.get(id) ?? []);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (status !== "running") return;
    const timer = window.setTimeout(() => dispatch({ type: "next", runId, cursor, length }), 1100);
    return () => window.clearTimeout(timer);
  }, [runId, status, cursor, length]);

  function switchBranch(next: number) {
    dispatch({ type: "stop", runId });
    select(next);
  }

  return (
    <div data-slot="reply-session" className="grid min-w-0 grid-cols-1 gap-3 rounded-xl border p-4 text-sm">
      <Checkpoint
        label={labels.saved}
        detail={checkpoint.callId}
        {...(branches.length === 1
          ? {
              onRestore: () => {
                dispatch({ type: "restore" });
                select(1);
                panel.current?.focus({ preventScroll: true });
              },
            }
          : {})}
        labels={labels.checkpoint}
      />
      <p data-call-id={checkpoint.callId} className="text-muted-foreground">
        {checkpoint.result}
      </p>
      <div
        ref={panel}
        tabIndex={-1}
        role="group"
        aria-label={labels[branch]}
        className="flex flex-wrap items-center gap-2 rounded-md"
      >
        <strong>{labels[branch]}</strong>
        <MessageBranches index={index} count={branches.length} onIndexChange={switchBranch} labels={labels.branches} />
        {branches.length > 1 && (
          <Button variant="outline" size="sm" aria-pressed={compare} onClick={() => setCompare(!compare)}>
            {labels.compare}
          </Button>
        )}
      </div>
      <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr))]">
        {(compare ? branches : [selected]).map((run) => (
          <div
            key={run.branch}
            data-branch={run.branch}
            data-run-id={run.id}
            data-status={run.status}
            className="grid content-start gap-1 rounded-lg bg-muted/50 p-3"
          >
            {compare && <strong className="text-xs">{labels[run.branch]}</strong>}
            <ResponseStream
              text={checkpoint[run.branch].slice(0, run.cursor).join(" ")}
              status={run.status === "running" ? "streaming" : "complete"}
            />
            {history.sent
              .filter((item) => item.branch === run.branch)
              .map(({ id }) => (
                <p key={id} data-message-id={id} className="mt-1 border-t pt-2 wrap-anywhere">
                  <span className="text-xs text-muted-foreground">{labels.sent}</span> {byId.get(id)?.text}
                </p>
              ))}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" disabled={status !== "stopped"} onClick={() => dispatch({ type: "resume", runId })}>
          {labels.resume}
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={status !== "running"}
          onClick={() => dispatch({ type: "stop", runId })}
        >
          {labels.stop}
        </Button>
        <span role="status" className="text-xs text-muted-foreground">
          {labels[status]}
        </span>
      </div>
      <MessageQueue
        items={pending}
        labels={labels.queue}
        onSendNow={(id) => dispatch({ type: "send", id, branch })}
        onRemove={(id) => dispatch({ type: "remove", id, branch })}
      />
    </div>
  );
}

export { ReplySession, type ReplyCheckpoint };
