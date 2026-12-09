# Notification list

The notifications received, grouped by day with the newest first: each with its icon, its time, its text and its actions. The unread ones stand out; each can be marked read or unread, or removed, and "Mark all as read" clears the count. Taking an action marks the notification read.

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/notification-list`, or `npx create-bodyshell add notification-list` in a project made by create-bodyshell
- **Import:** `import NotificationList from '@/components/ui/bodyshell/NotificationList.vue'`
- **Brings along:** `button`

## Example

```vue
<NotificationList
  class="overlays__notifications"
  :items="notificationItems"
  @mark-read="notifications.markRead"
  @mark-all-read="notifications.markAllRead"
  @remove="notifications.remove"
  @action="onNotificationAction"
/>
```

From [`templates/vue/src/pages/gallery/GalleryOverlays.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryOverlays.vue#L279), where it builds and runs; the names it uses without defining them come from that page.

## NotificationList

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `NotificationItem[]` | required |  |
| `today` | `IsoDate` |  | The day it is, for "Today" and "Yesterday": the real one when left out. |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `markRead` | `id: string, read: boolean` |  |
| `markAllRead` |  |  |
| `remove` | `id: string` |  |
| `action` | `id: string, action: string` | An action of a notification was taken; the notification is marked read first. |

## Texts

It reads the vue-i18n keys `controls.notifications.empty`, `controls.notifications.markAllRead`, `controls.notifications.markRead`, `controls.notifications.markUnread`, `controls.notifications.remove`, `controls.notifications.title`, `controls.notifications.unread`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
