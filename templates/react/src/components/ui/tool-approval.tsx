// An agent asks before it acts: what it wants to do, with which tool and
// which values, and three answers: once, always, no. Answered, the card
// folds to one line that stays in the conversation. After the Tool Approval
// of beUI (MIT), on this folder's collapsible.
import { cn } from "cn";
import { ChevronDownIcon, CircleCheckIcon, CircleSlashIcon, ShieldQuestionIcon } from "lucide-react";

import { Badge } from "./badge.tsx";
import { Button } from "./button.tsx";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible.tsx";

type ApprovalStatus = "pending" | "approved" | "denied";
type ApprovalRisk = "low" | "medium" | "high";

interface ApprovalParameter {
  readonly label: string;
  readonly value: React.ReactNode;
}

interface ToolApprovalLabels {
  readonly approve: string;
  readonly always: string;
  readonly deny: string;
  readonly details: string;
  readonly approved: string;
  readonly denied: string;
  readonly risk: Readonly<Record<ApprovalRisk, string>>;
}

const RISK_TONES: Readonly<Record<ApprovalRisk, string>> = {
  low: "bg-success/15 text-foreground",
  medium: "bg-warning/20 text-foreground",
  high: "bg-destructive/15 text-destructive",
};

function ToolApproval({
  tool,
  title,
  description,
  parameters = [],
  risk,
  status = "pending",
  onApprove,
  onAlwaysAllow,
  onDeny,
  labels,
  className,
}: {
  /** The tool's name, as the model calls it. */
  readonly tool: string;
  /** What the agent wants to do, in plain words. */
  readonly title: string;
  readonly description?: React.ReactNode;
  /** The values the tool would be called with, under "details". */
  readonly parameters?: ReadonlyArray<ApprovalParameter>;
  readonly risk?: ApprovalRisk;
  readonly status?: ApprovalStatus;
  readonly onApprove: () => void;
  /** Without it, there is no "always allow". */
  readonly onAlwaysAllow?: () => void;
  readonly onDeny: () => void;
  readonly labels: ToolApprovalLabels;
  readonly className?: string;
}) {
  if (status !== "pending") {
    const approved = status === "approved";
    return (
      <p
        data-slot="tool-approval"
        data-status={status}
        className={cn(
          "flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground duration-200 animate-in fade-in",
          className,
        )}
      >
        {approved ? (
          <CircleCheckIcon aria-hidden className="size-3.5 shrink-0 text-success" />
        ) : (
          <CircleSlashIcon aria-hidden className="size-3.5 shrink-0" />
        )}
        <span className="shrink-0 font-medium text-foreground">
          {approved ? labels.approved : labels.denied}
        </span>
        <span className="min-w-0 truncate">{title}</span>
      </p>
    );
  }

  return (
    <div
      data-slot="tool-approval"
      data-status={status}
      role="group"
      aria-label={title}
      className={cn("grid grid-cols-[minmax(0,1fr)] gap-3 rounded-xl border bg-card p-3 text-sm", className)}
    >
      <div className="flex items-start gap-2.5">
        <span
          aria-hidden
          className="grid size-7 shrink-0 place-items-center rounded-lg bg-warning/20 text-foreground"
        >
          <ShieldQuestionIcon className="size-4" />
        </span>
        <div className="grid min-w-0 flex-1 gap-0.5">
          <p className="leading-5 font-medium">{title}</p>
          <p className="truncate font-mono text-xs text-muted-foreground">{tool}</p>
        </div>
        {risk !== undefined && (
          <Badge variant="secondary" className={RISK_TONES[risk]}>
            {labels.risk[risk]}
          </Badge>
        )}
      </div>
      {description !== undefined && <p className="text-muted-foreground">{description}</p>}
      {parameters.length > 0 && (
        <Collapsible>
          <CollapsibleTrigger className="group/trigger flex items-center gap-1 rounded-md text-xs text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
            {labels.details}
            <ChevronDownIcon
              aria-hidden
              className="size-3.5 transition-transform duration-200 group-data-panel-open/trigger:rotate-180"
            />
          </CollapsibleTrigger>
          <CollapsibleContent>
            <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 rounded-lg bg-muted/60 p-2.5 text-xs">
              {parameters.map((parameter) => (
                <div key={parameter.label} className="contents">
                  <dt className="text-muted-foreground">{parameter.label}</dt>
                  <dd className="font-mono break-all">{parameter.value}</dd>
                </div>
              ))}
            </dl>
          </CollapsibleContent>
        </Collapsible>
      )}
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={onDeny} className="mr-auto">
          {labels.deny}
        </Button>
        {onAlwaysAllow !== undefined && (
          <Button variant="outline" size="sm" onClick={onAlwaysAllow}>
            {labels.always}
          </Button>
        )}
        <Button size="sm" onClick={onApprove}>
          {labels.approve}
        </Button>
      </div>
    </div>
  );
}

export {
  type ApprovalParameter,
  type ApprovalRisk,
  type ApprovalStatus,
  ToolApproval,
  type ToolApprovalLabels,
};
