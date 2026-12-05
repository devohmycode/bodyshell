// An agent's plan as a list of tasks: waiting, under way, done or dropped.
// A ring in the header fills as tasks are done, and the list folds once
// they all are. After the Todo List of beUI (MIT), on this folder's
// collapsible.
import { cn } from "cn";
import { ChevronDownIcon, CircleCheckIcon, CircleDashedIcon, CircleSlashIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible.tsx";
import { ProgressRing } from "./progress.tsx";

type TodoStatus = "pending" | "in-progress" | "completed" | "cancelled";

interface TodoItem {
  readonly id: string;
  readonly title: string;
  readonly status: TodoStatus;
  /** A second, quiet line: what the task is at. */
  readonly detail?: string;
}

function TodoSign({ status }: { readonly status: TodoStatus }) {
  if (status === "in-progress") {
    return <ProgressRing value={null} size={14} className="text-primary" />;
  }
  if (status === "completed") {
    return (
      <CircleCheckIcon aria-hidden className="size-3.5 text-success duration-200 animate-in zoom-in-50" />
    );
  }
  if (status === "cancelled") {
    return <CircleSlashIcon aria-hidden className="size-3.5 text-muted-foreground" />;
  }
  return <CircleDashedIcon aria-hidden className="size-3.5 text-muted-foreground" />;
}

function TodoList({
  title,
  items,
  open,
  defaultOpen = true,
  onOpenChange,
  collapseOnComplete = true,
  maxHeight = 248,
  labels,
  className,
}: {
  readonly title: string;
  readonly items: ReadonlyArray<TodoItem>;
  readonly open?: boolean;
  readonly defaultOpen?: boolean;
  readonly onOpenChange?: (open: boolean) => void;
  /** Folds the list once every task is done or dropped. */
  readonly collapseOnComplete?: boolean;
  /** Height, in pixels, from which the list scrolls. */
  readonly maxHeight?: number;
  readonly labels: {
    /** The header's count: "2 of 5". */
    readonly progress: (completed: number, total: number) => string;
    /** How each state is said to a screen reader. */
    readonly status: Readonly<Record<TodoStatus, string>>;
  };
  readonly className?: string;
}) {
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const isOpen = open ?? ownOpen;
  const total = items.filter((item) => item.status !== "cancelled").length;
  const completed = items.filter((item) => item.status === "completed").length;
  const finished = total > 0 && completed === total;

  const change = (next: boolean) => {
    if (open === undefined) setOwnOpen(next);
    onOpenChange?.(next);
  };

  // Folds once when the last task is done, and opens again when work resumes.
  const before = useRef(finished);
  useEffect(() => {
    if (before.current === finished) return;
    before.current = finished;
    if (collapseOnComplete) change(!finished);
  });

  return (
    <Collapsible
      data-slot="todo-list"
      data-finished={finished || undefined}
      open={isOpen}
      onOpenChange={change}
      className={cn("overflow-hidden rounded-xl border bg-card text-sm", className)}
    >
      <CollapsibleTrigger className="group/trigger flex w-full items-center gap-2 px-3 py-2 text-left outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset">
        <ProgressRing
          value={total === 0 ? 0 : (completed / total) * 100}
          className={finished ? "text-success" : "text-primary"}
        />
        <span className="min-w-0 flex-1 truncate font-medium">{title}</span>
        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
          {labels.progress(completed, total)}
        </span>
        <ChevronDownIcon
          aria-hidden
          className="size-3.5 shrink-0 text-muted-foreground transition-transform duration-200 group-data-panel-open/trigger:rotate-180"
        />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <ul style={{ maxHeight }} className="grid gap-0.5 overflow-y-auto border-t p-1.5">
          {items.map((item) => (
            <li
              key={item.id}
              data-status={item.status}
              className="flex items-start gap-2 rounded-md px-1.5 py-1"
            >
              <span className="mt-[0.2rem] shrink-0">
                <TodoSign status={item.status} />
              </span>
              <span className="grid min-w-0 gap-0.5">
                <span
                  className={cn(
                    "leading-5 transition-colors duration-300",
                    (item.status === "completed" || item.status === "cancelled") &&
                      "text-muted-foreground line-through decoration-muted-foreground/50",
                  )}
                >
                  {item.title}
                  <span className="sr-only"> ({labels.status[item.status]})</span>
                </span>
                {item.detail !== undefined && item.status === "in-progress" && (
                  <span className="text-xs leading-4 text-muted-foreground">{item.detail}</span>
                )}
              </span>
            </li>
          ))}
        </ul>
      </CollapsibleContent>
    </Collapsible>
  );
}

export { type TodoItem, TodoList, type TodoStatus };
