// What can be done with an answer, in a quiet row under it: copy, try
// again, say whether it helped. After the Message Actions of affectUI and
// the Streaming Response of beUI (MIT).
import { cn } from "cn";
import { CheckIcon, CopyIcon, ThumbsDownIcon, ThumbsUpIcon } from "lucide-react";

import { Button } from "./button.tsx";
import { useCopied } from "./lib/clipboard.ts";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip.tsx";

function MessageActions({
  label,
  className,
  ...props
}: React.ComponentProps<"div"> & {
  /** Names the row for a screen reader. */
  readonly label: string;
}) {
  return (
    <div
      data-slot="message-actions"
      role="group"
      aria-label={label}
      className={cn("flex items-center gap-0.5 text-muted-foreground", className)}
      {...props}
    />
  );
}

/** One action: a sign alone, named by `label` in a hint and for a screen reader. */
function MessageAction({
  label,
  pressed,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof Button>, "aria-label"> & {
  readonly label: string;
  /** For an action that stays on, such as "helpful". */
  readonly pressed?: boolean;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={label}
            aria-pressed={pressed}
            className={cn(
              "text-muted-foreground active:scale-95 aria-pressed:bg-muted aria-pressed:text-foreground",
              className,
            )}
            {...props}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

function MessageCopyAction({
  text,
  labels,
}: {
  /** What goes to the clipboard. */
  readonly text: string;
  readonly labels: { readonly copy: string; readonly copied: string };
}) {
  const [copied, copy] = useCopied();
  return (
    <>
      <MessageAction label={copied ? labels.copied : labels.copy} onClick={() => copy(text)}>
        {copied ? (
          <CheckIcon className="text-success duration-150 animate-in zoom-in-50" />
        ) : (
          <CopyIcon className="duration-150 animate-in zoom-in-75" />
        )}
      </MessageAction>
      <span role="status" className="sr-only">
        {copied ? labels.copied : ""}
      </span>
    </>
  );
}

type Feedback = "helpful" | "not-helpful";

/** Two signs of which one at most stays on; a second press takes it back. */
function MessageFeedback({
  value,
  onValueChange,
  labels,
}: {
  readonly value: Feedback | null;
  readonly onValueChange: (value: Feedback | null) => void;
  readonly labels: { readonly helpful: string; readonly notHelpful: string };
}) {
  return (
    <>
      <MessageAction
        label={labels.helpful}
        pressed={value === "helpful"}
        onClick={() => onValueChange(value === "helpful" ? null : "helpful")}
      >
        <ThumbsUpIcon />
      </MessageAction>
      <MessageAction
        label={labels.notHelpful}
        pressed={value === "not-helpful"}
        onClick={() => onValueChange(value === "not-helpful" ? null : "not-helpful")}
      >
        <ThumbsDownIcon />
      </MessageAction>
    </>
  );
}

export { type Feedback, MessageAction, MessageActions, MessageCopyAction, MessageFeedback };
