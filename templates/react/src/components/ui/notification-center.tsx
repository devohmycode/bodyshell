// A bell that counts the unread notifications and opens their list beside
// it. The notifications come from a store (lib/notifications.ts) that the
// application keeps, and a notification can also show as a toast when it
// comes. `useNotifications` gives a store's notifications to any component.
import { cn } from "cn";
import { BellIcon } from "lucide-react";
import { useSyncExternalStore } from "react";

import { Button } from "./button.tsx";
import type { IsoDate } from "./lib/dates.ts";
import { badgeText, type NotificationItem, type NotificationStore, unreadCount } from "./lib/notifications.ts";
import { NotificationList, type NotificationListLabels } from "./notification-list.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.tsx";

export interface NotificationCenterLabels extends NotificationListLabels {
  /** Names the bell, with the number of unread notifications. */
  readonly open: (unread: number) => string;
}

/** The notifications of a store, for a component to draw. */
export function useNotifications(store: NotificationStore): ReadonlyArray<NotificationItem> {
  return useSyncExternalStore(store.subscribe, store.getItems);
}

function NotificationCenter({
  store,
  onAction,
  locale,
  today,
  labels,
  className,
}: {
  readonly store: NotificationStore;
  /** An action of a notification was taken; the notification is marked read first. */
  readonly onAction?: (id: string, action: string) => void;
  /** The language of the days and times: the browser's when left out. */
  readonly locale?: string;
  /** The day it is, for "Today" and "Yesterday": the real one when left out. */
  readonly today?: IsoDate;
  readonly labels: NotificationCenterLabels;
  readonly className?: string;
}) {
  const items = useNotifications(store);
  const unread = unreadCount(items);
  return (
    <Popover>
      <PopoverTrigger
        render={<Button variant="ghost" size="icon" className={cn("relative", className)} />}
        aria-label={labels.open(unread)}
        data-slot="notification-center"
      >
        <BellIcon />
        {unread === 0 ? null : (
          <span
            aria-hidden
            className="absolute -top-0.5 -right-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[0.625rem] leading-none font-semibold text-primary-foreground tabular-nums"
          >
            {badgeText(unread)}
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent align="end" className="max-h-[min(32rem,70vh)] w-[min(24rem,calc(100vw-2rem))] overflow-y-auto">
        <NotificationList
          items={items}
          onMarkRead={store.markRead}
          onMarkAllRead={store.markAllRead}
          onRemove={store.remove}
          labels={labels}
          {...(onAction === undefined ? {} : { onAction })}
          {...(locale === undefined ? {} : { locale })}
          {...(today === undefined ? {} : { today })}
        />
      </PopoverContent>
    </Popover>
  );
}

export { NotificationCenter };
