// The messages typed while a reply was still being written: they wait in
// a stack over the input, in the order they will be sent, and each can be
// sent at once, taken back into the input or dropped. After the Message
// queue of assistant-ui (MIT) and the Queue of AI Elements (Apache-2.0).
import { cn } from "cn";
import { ChevronDownIcon, CornerDownRightIcon, ListEndIcon, PaperclipIcon, PencilIcon, XIcon } from "lucide-react";

import { Button } from "./button.tsx";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible.tsx";

interface QueuedMessage {
  readonly id: string;
  readonly text: string;
  /** How many files go with the message. */
  readonly attachments?: number;
}

interface MessageQueueLabels {
  /** The stack's title: "2 messages en attente". */
  readonly title: (count: number) => string;
  readonly sendNow: string;
  readonly edit: string;
  readonly remove: string;
  /** The files of a message: "2 attachments". */
  readonly attachments: (count: number) => string;
}

function MessageQueue({
  items,
  onSendNow,
  onEdit,
  onRemove,
  defaultOpen = true,
  labels,
  className,
}: {
  readonly items: ReadonlyArray<QueuedMessage>;
  /** Sends a message without waiting for its turn; without it, no button. */
  readonly onSendNow?: (id: string) => void;
  /** Takes a message back into the input; without it, no button. */
  readonly onEdit?: (id: string) => void;
  readonly onRemove: (id: string) => void;
  readonly defaultOpen?: boolean;
  readonly labels: MessageQueueLabels;
  readonly className?: string;
}) {
  if (items.length === 0) return null;
  return (
    <Collapsible
      data-slot="message-queue"
      defaultOpen={defaultOpen}
      className={cn("grid grid-cols-[minmax(0,1fr)] rounded-xl border bg-card text-sm", className)}
    >
      <CollapsibleTrigger className="group/trigger flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset">
        <ListEndIcon aria-hidden className="size-3.5 shrink-0" />
        <span className="min-w-0 flex-1 truncate text-xs font-medium">{labels.title(items.length)}</span>
        <ChevronDownIcon
          aria-hidden
          className="size-3.5 shrink-0 transition-transform duration-200 group-data-panel-open/trigger:rotate-180"
        />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <ol className="grid grid-cols-[minmax(0,1fr)] gap-px border-t p-1">
          {items.map((item, index) => (
            <li
              key={item.id}
              data-slot="message-queue-item"
              className="group/item grid grid-cols-[1.25rem_minmax(0,1fr)_auto] items-start gap-x-1.5 rounded-lg px-1.5 py-1.5 hover:bg-muted/50"
            >
              <span aria-hidden className="pt-px text-center text-xs text-muted-foreground tabular-nums">
                {index + 1}
              </span>
              <span className="grid grid-cols-[minmax(0,1fr)] gap-0.5">
                <span className="line-clamp-2 wrap-anywhere">{item.text}</span>
                {item.attachments !== undefined && item.attachments > 0 && (
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <PaperclipIcon aria-hidden className="size-3" />
                    {labels.attachments(item.attachments)}
                  </span>
                )}
              </span>
              <span className="flex items-center text-muted-foreground">
                {onSendNow !== undefined && (
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={labels.sendNow}
                    title={labels.sendNow}
                    onClick={() => onSendNow(item.id)}
                  >
                    <CornerDownRightIcon />
                  </Button>
                )}
                {onEdit !== undefined && (
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={labels.edit}
                    title={labels.edit}
                    onClick={() => onEdit(item.id)}
                  >
                    <PencilIcon />
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={labels.remove}
                  title={labels.remove}
                  onClick={() => onRemove(item.id)}
                >
                  <XIcon />
                </Button>
              </span>
            </li>
          ))}
        </ol>
      </CollapsibleContent>
    </Collapsible>
  );
}

export { MessageQueue, type MessageQueueLabels, type QueuedMessage };
