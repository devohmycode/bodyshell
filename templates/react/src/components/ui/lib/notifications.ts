// The notifications an application received, read or not, and the store
// that keeps them: it counts the unread ones, marks them read, and groups
// them by day, newest first. A notification added with `toast` also goes to
// the toast function the store was given. Pure: no DOM, no React.
import { daysBetween, formatDate, type IsoDate, today } from "./dates.ts";

/** Its icon and colour: information, a success or a problem. */
export type NotificationTone = "info" | "success" | "danger";

/** What a notification offers to do: a button with this label. */
export interface NotificationAction {
  readonly id: string;
  readonly label: string;
}

export interface NotificationItem {
  readonly id: string;
  readonly title: string;
  readonly body?: string;
  readonly tone: NotificationTone;
  /** When it came, in milliseconds since 1970. */
  readonly at: number;
  readonly read: boolean;
  readonly actions?: ReadonlyArray<NotificationAction>;
}

/** A notification to add: the store gives it an id, the time and the unread state when they are left out. */
export interface NewNotification {
  readonly id?: string;
  readonly title: string;
  readonly body?: string;
  readonly tone?: NotificationTone;
  readonly at?: number;
  readonly read?: boolean;
  readonly actions?: ReadonlyArray<NotificationAction>;
}

/** The notifications of one day, newest first. */
export interface NotificationDay {
  readonly day: IsoDate;
  readonly items: ReadonlyArray<NotificationItem>;
}

export interface NotificationStore {
  /** The notifications, newest first; the same array until something changes. */
  readonly getItems: () => ReadonlyArray<NotificationItem>;
  /** Follows the notifications; gives the function that stops it. */
  readonly subscribe: (listener: () => void) => () => void;
  /** Adds a notification and gives its id; with `toast`, it also goes to the store's toast function. */
  readonly add: (notification: NewNotification, options?: { readonly toast?: boolean }) => string;
  /** Marks a notification read, or unread again. */
  readonly markRead: (id: string, read?: boolean) => void;
  readonly markAllRead: () => void;
  readonly remove: (id: string) => void;
  readonly clear: () => void;
}

export const unreadCount = (items: ReadonlyArray<NotificationItem>): number =>
  items.filter((item) => !item.read).length;

/** What a badge shows of a count: nothing at 0, the count up to 99, then "99+". */
export function badgeText(count: number): string {
  if (count <= 0) return "";
  return count > 99 ? "99+" : String(count);
}

/** The day a time falls on, where the user is. */
export const dayOf = (at: number): IsoDate => today(new Date(at));

/** The notifications grouped by day, the newest day and the newest notification first. */
export function groupByDay(items: ReadonlyArray<NotificationItem>): NotificationDay[] {
  const days = new Map<IsoDate, NotificationItem[]>();
  for (const item of [...items].sort((a, b) => b.at - a.at)) {
    const day = dayOf(item.at);
    const list = days.get(day);
    if (list === undefined) days.set(day, [item]);
    else list.push(item);
  }
  return [...days].map(([day, list]) => ({ day, items: list }));
}

const capitalize = (text: string, locale?: string) => text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);

/**
 * A day as a list of notifications heads it, from `now`: "Today",
 * "Yesterday", then "Monday, November 30", with the year when it is not
 * this one; in French, "Aujourd'hui", "Hier", "Lundi 30 novembre".
 */
export function dayHeading(day: IsoDate, now: IsoDate, locale?: string): string {
  const offset = daysBetween(now, day);
  if (offset === 0 || offset === -1) {
    return capitalize(new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(offset, "day"), locale);
  }
  const options: Intl.DateTimeFormatOptions =
    day.slice(0, 4) === now.slice(0, 4) ? { weekday: "long", day: "numeric", month: "long" } : { dateStyle: "long" };
  return capitalize(formatDate(day, locale, options), locale);
}

/** The time a notification came, as the language writes it: "2:32 PM", "14:32". */
export function notificationTime(at: number, locale?: string): string {
  return new Intl.DateTimeFormat(locale, { timeStyle: "short" }).format(at);
}

/**
 * A store of notifications, which starts with `initial`. `toast` shows a
 * notification added with the `toast` option, such as the toast module's
 * `notify`; `now` gives the time of a notification added without one.
 */
export function createNotificationStore({
  toast,
  now = Date.now,
  initial = [],
}: {
  readonly toast?: (notification: NotificationItem) => void;
  readonly now?: () => number;
  readonly initial?: ReadonlyArray<NewNotification>;
} = {}): NotificationStore {
  let count = 0;
  const listeners = new Set<() => void>();
  const make = (notification: NewNotification): NotificationItem => {
    count += 1;
    const { body, actions } = notification;
    return {
      id: notification.id ?? `notification-${count}`,
      title: notification.title,
      tone: notification.tone ?? "info",
      at: notification.at ?? now(),
      read: notification.read ?? false,
      ...(body === undefined ? {} : { body }),
      ...(actions === undefined ? {} : { actions }),
    };
  };
  // The newest first; of two that came at the same time, the one added last.
  const newestFirst = (list: ReadonlyArray<NotificationItem>) => [...list].sort((a, b) => b.at - a.at);
  let items: ReadonlyArray<NotificationItem> = newestFirst(initial.map(make).reverse());
  const publish = (next: ReadonlyArray<NotificationItem>) => {
    items = next;
    for (const listener of [...listeners]) listener();
  };

  return {
    getItems: () => items,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    add: (notification, options = {}) => {
      const item = make(notification);
      publish(newestFirst([item, ...items.filter((other) => other.id !== item.id)]));
      if (options.toast === true) toast?.(item);
      return item.id;
    },
    markRead: (id, read = true) => {
      if (!items.some((item) => item.id === id && item.read !== read)) return;
      publish(items.map((item) => (item.id === id ? { ...item, read } : item)));
    },
    markAllRead: () => {
      if (unreadCount(items) === 0) return;
      publish(items.map((item) => (item.read ? item : { ...item, read: true })));
    },
    remove: (id) => {
      if (!items.some((item) => item.id === id)) return;
      publish(items.filter((item) => item.id !== id));
    },
    clear: () => {
      if (items.length > 0) publish([]);
    },
  };
}
