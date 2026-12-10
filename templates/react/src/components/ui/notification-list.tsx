// The notifications received, grouped by day with the newest first: each
// with its icon, its time, its text and its actions. The unread ones stand
// out; each can be marked read or unread, or removed, and "Mark all as read"
// clears the count. Taking an action marks the notification read.
import { cn } from "cn";
import {
  CheckCheckIcon,
  CircleAlertIcon,
  CircleCheckIcon,
  CircleDotIcon,
  CircleIcon,
  InfoIcon,
  XIcon,
} from "lucide-react";
import { useId } from "react";

import { Button } from "./button.tsx";
import { type IsoDate, today as realToday } from "./lib/dates.ts";
import { dayHeading, groupByDay, type NotificationItem, notificationTime, unreadCount } from "./lib/notifications.ts";

export interface NotificationListLabels {
  /** Names the list: "Notifications". */
  readonly title: string;
  readonly markAllRead: string;
  readonly markRead: string;
  readonly markUnread: string;
  readonly remove: (title: string) => string;
  /** Said after the title of a notification still unread. */
  readonly unread: string;
  readonly empty: string;
}

const ICONS = { info: InfoIcon, success: CircleCheckIcon, danger: CircleAlertIcon } as const;
const TONES = { info: "text-primary", success: "text-success", danger: "text-destructive" } as const;

function NotificationList({
  items,
  onMarkRead,
  onMarkAllRead,
  onRemove,
  onAction,
  locale,
  today,
  labels,
  className,
}: {
  readonly items: ReadonlyArray<NotificationItem>;
  readonly onMarkRead: (id: string, read: boolean) => void;
  readonly onMarkAllRead: () => void;
  readonly onRemove: (id: string) => void;
  /** An action of a notification was taken; the notification is marked read first. */
  readonly onAction?: (id: string, action: string) => void;
  /** The language of the days and times: the browser's when left out. */
  readonly locale?: string;
  /** The day it is, for "Today" and "Yesterday": the real one when left out. */
  readonly today?: IsoDate;
  readonly labels: NotificationListLabels;
  readonly className?: string;
}) {
  const id = useId();
  const day = today ?? realToday();
  const groups = groupByDay(items);
  return (
    <section data-slot="notification-list" aria-labelledby={`${id}-title`} className={cn("grid gap-2", className)}>
      <header className="flex items-center justify-between gap-2">
        <h2 id={`${id}-title`} className="text-sm font-semibold">
          {labels.title}
        </h2>
        <Button variant="ghost" size="sm" disabled={unreadCount(items) === 0} onClick={onMarkAllRead}>
          <CheckCheckIcon />
          {labels.markAllRead}
        </Button>
      </header>
      {groups.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">{labels.empty}</p>
      ) : (
        groups.map((group) => (
          <section key={group.day} aria-labelledby={`${id}-${group.day}`} className="grid gap-1">
            <h3 id={`${id}-${group.day}`} className="px-2 text-xs font-medium text-muted-foreground">
              {dayHeading(group.day, day, locale)}
            </h3>
            <ul className="grid gap-1">
              {group.items.map((item) => {
                const Icon = ICONS[item.tone];
                return (
                  <li
                    key={item.id}
                    data-unread={item.read ? undefined : ""}
                    className="flex gap-2.5 rounded-lg px-2 py-2 data-unread:bg-primary/8"
                  >
                    <Icon aria-hidden className={cn("mt-0.5 size-4 shrink-0", TONES[item.tone])} />
                    <div className="grid min-w-0 flex-1 gap-0.5">
                      <p className={cn("text-sm wrap-anywhere", !item.read && "font-medium")}>
                        {item.title}
                        {item.read ? null : <span className="sr-only">, {labels.unread}</span>}
                      </p>
                      {item.body === undefined ? null : (
                        <p className="text-xs text-muted-foreground wrap-anywhere">{item.body}</p>
                      )}
                      <time
                        dateTime={new Date(item.at).toISOString()}
                        className="text-xs text-muted-foreground tabular-nums"
                      >
                        {notificationTime(item.at, locale)}
                      </time>
                      {item.actions === undefined || item.actions.length === 0 ? null : (
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          {item.actions.map((action) => (
                            <Button
                              key={action.id}
                              variant="outline"
                              size="xs"
                              onClick={() => {
                                onMarkRead(item.id, true);
                                onAction?.(item.id, action.id);
                              }}
                            >
                              {action.label}
                            </Button>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex shrink-0 items-start gap-0.5">
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        aria-label={item.read ? labels.markUnread : labels.markRead}
                        title={item.read ? labels.markUnread : labels.markRead}
                        onClick={() => onMarkRead(item.id, !item.read)}
                      >
                        {item.read ? <CircleIcon /> : <CircleDotIcon className="text-primary" />}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        aria-label={labels.remove(item.title)}
                        title={labels.remove(item.title)}
                        onClick={() => onRemove(item.id)}
                      >
                        <XIcon />
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}
    </section>
  );
}

export { NotificationList };
