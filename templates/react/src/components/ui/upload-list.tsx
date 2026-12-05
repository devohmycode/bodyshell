// The list of files being uploaded, each with its size, where it stands and
// its actions. A file waits, is being sent (a bar says how far), is sent,
// failed, was stopped, or is refused, with the reason; it can be stopped,
// sent again or taken off the list. The files come from a queue of uploads
// (lib/uploads.ts), which `useUploads` keeps for a component.
import { cn } from "cn";
import { CheckIcon, CircleAlertIcon, FileIcon, RotateCwIcon, XIcon } from "lucide-react";

import { Button } from "./button.tsx";
import { formatBytes, type UploadItem } from "./lib/uploads.ts";
import { Progress } from "./progress.tsx";

export interface UploadListLabels {
  /** Names the list. */
  readonly list: string;
  readonly queued: string;
  /** A sending under way: "Uploading: 40%". */
  readonly sending: (percent: number) => string;
  readonly done: string;
  /** A failure, with the reason the application gave when it gave one. */
  readonly failed: (reason?: string) => string;
  readonly canceled: string;
  readonly refusedType: string;
  /** Over the size allowed, written out: "Over 2 MB". */
  readonly refusedSize: (max: string) => string;
  readonly refusedCount: (max: number) => string;
  readonly cancel: (name: string) => string;
  readonly retry: (name: string) => string;
  readonly remove: (name: string) => string;
}

function UploadList({
  items,
  onCancel,
  onRetry,
  onRemove,
  locale,
  labels,
  className,
}: {
  readonly items: ReadonlyArray<UploadItem>;
  /** Stops a file that waits or is being sent. */
  readonly onCancel: (id: string) => void;
  /** Sends again a file that failed or was stopped. */
  readonly onRetry: (id: string) => void;
  /** Takes off the list a file that is no longer waiting or being sent. */
  readonly onRemove: (id: string) => void;
  /** The language the sizes are written in: the browser's when left out. */
  readonly locale?: Intl.LocalesArgument;
  readonly labels: UploadListLabels;
  readonly className?: string;
}) {
  if (items.length === 0) return null;
  const size = (bytes: number) => formatBytes(bytes, locale);
  /** Where a file stands, in words. */
  const status = (item: UploadItem): string => {
    if (item.state === "queued") return labels.queued;
    if (item.state === "sending") return labels.sending(Math.round(item.progress * 100));
    if (item.state === "done") return labels.done;
    if (item.state === "failed") return labels.failed(item.error);
    if (item.state === "canceled") return labels.canceled;
    if (item.refusal === "size" && item.limit !== undefined) return labels.refusedSize(size(item.limit));
    if (item.refusal === "count" && item.limit !== undefined) return labels.refusedCount(item.limit);
    return labels.refusedType;
  };
  return (
    <ul data-slot="upload-list" aria-label={labels.list} className={cn("grid gap-1.5", className)}>
      {items.map((item) => {
        const wrong = item.state === "failed" || item.state === "refused";
        const active = item.state === "queued" || item.state === "sending";
        const Icon = item.state === "done" ? CheckIcon : wrong ? CircleAlertIcon : FileIcon;
        return (
          <li
            key={item.id}
            data-state={item.state}
            className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2 text-sm"
          >
            <Icon
              aria-hidden
              className={cn(
                "size-4 shrink-0 text-muted-foreground",
                item.state === "done" && "text-success",
                wrong && "text-destructive",
              )}
            />
            <div className="grid min-w-0 flex-1 gap-0.5">
              <span className="truncate font-medium" title={item.name}>
                {item.name}
              </span>
              <span className={cn("truncate text-xs text-muted-foreground", wrong && "text-destructive")}>
                {size(item.size)} · {status(item)}
              </span>
              {item.state === "sending" ? (
                <Progress
                  value={Math.round(item.progress * 100)}
                  aria-label={labels.sending(Math.round(item.progress * 100))}
                  className="mt-1"
                />
              ) : null}
            </div>
            <div className="flex shrink-0 items-center gap-0.5">
              {item.state === "failed" || item.state === "canceled" ? (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={labels.retry(item.name)}
                  onClick={() => onRetry(item.id)}
                >
                  <RotateCwIcon />
                </Button>
              ) : null}
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={active ? labels.cancel(item.name) : labels.remove(item.name)}
                onClick={() => (active ? onCancel(item.id) : onRemove(item.id))}
              >
                <XIcon />
              </Button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

// The queue of a component: the registry carries it with the list.
export { useUploads } from "./lib/use-uploads.ts";
export { UploadList };
