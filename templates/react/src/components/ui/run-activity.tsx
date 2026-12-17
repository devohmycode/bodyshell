// One activity log per run. Use the conversation, branch and run IDs as the key.
// Calls keep their own IDs, even when two tasks use the same tool at once.
import { useState } from "react";

import { type ActivityKind, AgentActivity } from "./agent-activity.tsx";
import { Button } from "./button.tsx";
import { ToolCall, ToolCallError, ToolCallSection, type ToolCallStatus } from "./tool-call.tsx";

interface RunCall {
  readonly id: string;
  readonly name: string;
  readonly target: string;
  readonly status: ToolCallStatus;
  /** Formatted in the reader's locale. */
  readonly duration?: string;
  readonly result?: string;
  readonly error?: string;
}

interface RunTask {
  readonly id: string;
  readonly title: string;
  readonly kind: ActivityKind;
  readonly parallel?: boolean;
  readonly calls: readonly RunCall[];
}

function RunActivity({
  title,
  duration,
  status,
  tasks,
  labels,
  onReturn,
}: {
  /** A short, distinct run name. */
  readonly title: string;
  /** Elapsed time, not the sum of overlapping calls. */
  readonly duration?: string;
  readonly status: "working" | "complete";
  readonly tasks: readonly RunTask[];
  readonly labels: {
    readonly errorsOnly: string;
    readonly noErrors: string;
    readonly parallel: string;
    readonly back: string;
    readonly result: string;
    readonly status: Readonly<Record<ToolCallStatus, string>>;
    readonly retry: string;
    readonly copy: string;
    readonly copied: string;
  };
  /** Restore focus to the message that started this run. */
  readonly onReturn: () => void;
}) {
  const [errorsOnly, setErrorsOnly] = useState(false);
  const items = tasks.flatMap((task) => {
    const calls = errorsOnly ? task.calls.filter((call) => call.status === "error") : task.calls;
    if (errorsOnly && !calls.length) return [];
    return [
      {
        id: task.id,
        kind: task.kind,
        title: task.title,
        detail: (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-1.5 text-foreground">
            {task.parallel && <span className="text-muted-foreground">{labels.parallel}</span>}
            {calls.map((call) => (
              <ToolCall
                key={call.id}
                name={call.name}
                summary={call.target}
                status={call.status}
                {...(call.duration === undefined ? {} : { duration: call.duration })}
                labels={labels}
              >
                <code className="wrap-anywhere">{call.target}</code>
                {call.error && <ToolCallError labels={labels}>{call.error}</ToolCallError>}
                {call.result !== undefined && (
                  <ToolCallSection title={labels.result} copyText={call.result} labels={labels}>
                    {call.result}
                  </ToolCallSection>
                )}
              </ToolCall>
            ))}
          </div>
        ),
      },
    ];
  });

  return (
    <div role="group" aria-label={title}>
      <AgentActivity
        status={status}
        items={items}
        labels={{ working: title, done: () => (duration ? `${title} · ${duration}` : title) }}
        collapseOnComplete={false}
        maxHeight={360}
        toolbar={
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant={errorsOnly ? "default" : "outline"}
              aria-pressed={errorsOnly}
              onClick={() => setErrorsOnly(!errorsOnly)}
            >
              {labels.errorsOnly}
            </Button>
            <Button size="sm" variant="ghost" onClick={onReturn}>
              {labels.back}
            </Button>
            <span role="status" className="text-sm text-muted-foreground">
              {errorsOnly && !items.length ? labels.noErrors : ""}
            </span>
          </div>
        }
      />
    </div>
  );
}

export { RunActivity, type RunCall, type RunTask };
