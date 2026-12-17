// Review one proposed edit, decide once, then show only the matching tool result.
import { type ComponentProps, useRef, useState } from "react";
import { Button } from "./button.tsx";
import { type DiffLine, FileDiff } from "./file-diff.tsx";
import { ToolApproval, type ToolApprovalLabels, type ApprovalRisk } from "./tool-approval.tsx";
import { ToolCall } from "./tool-call.tsx";

interface EditFile {
  file: string;
  lines: DiffLine[];
}

interface EditRequest {
  conversationId: string;
  branchId: string;
  runId: string;
  callId: string;
  tool: string;
  scope: string;
  proposed: EditFile[];
}

type EditChoice = "approved" | "denied" | "cancelled";

interface EditResult {
  request: EditRequest;
  applied: EditFile[];
  error?: string;
}

// A changed scope or even a changed line requires a fresh decision.
function identity(request: EditRequest) {
  const { conversationId, branchId, runId, callId, tool, scope, proposed } = request;
  return JSON.stringify([
    conversationId,
    branchId,
    runId,
    callId,
    tool,
    scope,
    proposed.map(({ file, lines }) => [
      file,
      lines.map(({ type, oldLine, newLine, content }) => [type, oldLine, newLine, content]),
    ]),
  ]);
}

interface EditApprovalProps {
  /** Supply a new call ID for every retry. Keep each request immutable. */
  readonly request: EditRequest;
  readonly title: string;
  readonly risk: ApprovalRisk;
  readonly expired?: boolean;
  /** Report what actually changed, including an empty list if no file changed. */
  readonly result?: EditResult | undefined;
  readonly onDecision: (request: EditRequest, choice: EditChoice) => void;
  readonly labels: {
    readonly scope: string;
    readonly proposed: string;
    readonly applied: string;
    readonly noChanges: string;
    readonly cancel: string;
    readonly cancelled: string;
    readonly expired: string;
    readonly approval: ToolApprovalLabels;
    readonly diff: ComponentProps<typeof FileDiff>["labels"];
    readonly call: ComponentProps<typeof ToolCall>["labels"];
  };
}

function EditApproval(props: EditApprovalProps) {
  return <Review key={identity(props.request)} {...props} />;
}

function Review({ request, title, risk, expired, result, onDecision, labels }: EditApprovalProps) {
  const [status, setStatus] = useState<EditChoice | "pending" | "expired">("pending");
  const answered = useRef(false);
  const summary = useRef<HTMLParagraphElement>(null);
  if (expired && status === "pending") setStatus("expired");
  function decide(choice: EditChoice) {
    if (answered.current || expired || status !== "pending") return;
    answered.current = true;
    setStatus(choice);
    summary.current?.focus({ preventScroll: true });
    onDecision(request, choice);
  }
  const receipt =
    status === "approved" && result && identity(result.request) === identity(request) ? result : undefined;
  const verdict =
    status === "approved" || status === "denied" ? labels.approval[status] : status === "pending" ? "" : labels[status];
  return (
    <div
      data-slot="edit-approval"
      data-status={status}
      data-call-id={request.callId}
      role="group"
      aria-label={title}
      className="grid grid-cols-[minmax(0,1fr)] gap-3 rounded-xl border bg-card p-4 text-sm"
    >
      <p ref={summary} tabIndex={-1} className="flex flex-wrap gap-2 wrap-anywhere">
        <code>
          {request.tool} · {request.callId}
        </code>
        <span className="text-muted-foreground">
          {labels.scope} <code>{request.scope}</code>
        </span>
        <strong role="status">{verdict}</strong>
      </p>
      <div role="group" aria-label={labels.proposed} className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2">
        <h4 className="font-medium">{labels.proposed}</h4>
        {request.proposed.map((change) => (
          <FileDiff key={change.file} {...change} labels={labels.diff} />
        ))}
      </div>
      {status === "pending" && (
        <div className="grid gap-1">
          <ToolApproval
            tool={request.tool}
            title={title}
            risk={risk}
            labels={labels.approval}
            onApprove={() => decide("approved")}
            onDeny={() => decide("denied")}
          />
          <Button className="justify-self-start" variant="ghost" size="sm" onClick={() => decide("cancelled")}>
            {labels.cancel}
          </Button>
        </div>
      )}
      {status === "approved" && (
        <ToolCall
          name={request.tool}
          summary={request.callId}
          status={receipt ? (receipt.error ? "error" : "success") : "running"}
          labels={labels.call}
          defaultOpen
        >
          {receipt && (
            <div role="group" aria-label={labels.applied} className="grid grid-cols-[minmax(0,1fr)] gap-2">
              <h4 className="font-medium">{labels.applied}</h4>
              {receipt.error && (
                <p role="alert" className="text-destructive">
                  {receipt.error}
                </p>
              )}
              {receipt.applied.length ? (
                receipt.applied.map((change) => <FileDiff key={change.file} {...change} labels={labels.diff} />)
              ) : (
                <p>{labels.noChanges}</p>
              )}
            </div>
          )}
        </ToolCall>
      )}
    </div>
  );
}

export { EditApproval, type EditRequest, type EditResult, type EditChoice, type EditFile };
