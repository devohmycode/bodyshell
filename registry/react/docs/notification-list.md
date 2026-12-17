# Notification list

The notifications received, grouped by day with the newest first: each with its icon, its time, its text and its actions. The unread ones stand out; each can be marked read or unread, or removed, and "Mark all as read" clears the count. Taking an action marks the notification read.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/notification-list`, or `npx create-bodyshell add notification-list` in a project made by create-bodyshell
- **Import:** `import { NotificationList } from "@/components/ui/bodyshell/notification-list"`
- **Brings along:** `button`

## Example

```tsx
<NotificationList
  items={items}
  onMarkRead={notificationStore.markRead}
  onMarkAllRead={notificationStore.markAllRead}
  onRemove={notificationStore.remove}
  onAction={act}
  locale={language}
  labels={t.ui.notifications}
  className="max-w-md rounded-lg border p-3"
/>
```

From [`templates/react/src/pages/gallery/ControlsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/ControlsMore.tsx#L1151), where it builds and runs; the names it uses without defining them come from that page.

## NotificationList

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `ReadonlyArray<NotificationItem>` | required |  |
| `onMarkRead` | `(id: string, read: boolean) => void` | required |  |
| `onMarkAllRead` | `() => void` | required |  |
| `onRemove` | `(id: string) => void` | required |  |
| `onAction` | `(id: string, action: string) => void` |  | An action of a notification was taken; the notification is marked read first. |
| `locale` | `string` |  | The language of the days and times: the browser's when left out. |
| `today` | `IsoDate` |  | The day it is, for "Today" and "Yesterday": the real one when left out. |
| `labels` | `NotificationListLabels` | required |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### NotificationListLabels

| Field | Type | Description |
| --- | --- | --- |
| `title` | `string` | Names the list: "Notifications". |
| `markAllRead` | `string` |  |
| `markRead` | `string` |  |
| `markUnread` | `string` |  |
| `remove` | `(title: string) => string` |  |
| `unread` | `string` | Said after the title of a notification still unread. |
| `empty` | `string` |  |

## Texts

Its `labels` property takes `title`, `markAllRead`, `markRead`, `markUnread`, `remove`, `unread`, `empty`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
