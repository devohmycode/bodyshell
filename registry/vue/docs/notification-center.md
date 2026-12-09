# Notification center

A bell that counts the unread notifications and opens their list beside it. The notifications come from a store (shared/notifications.ts) that the application keeps, and a notification can also show as a toast when it comes.

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/notification-center`, or `npx create-bodyshell add notification-center` in a project made by create-bodyshell
- **Import:** `import NotificationCenter from '@/components/ui/bodyshell/NotificationCenter.vue'`
- **Brings along:** `button`, `notification-list`, `popover`

## Example

```vue
<!-- The store is the application's; the bell counts its unread notifications. -->
<NotificationCenter :store="notifications" @action="onNotificationAction" />
```

From [`templates/vue/src/pages/gallery/GalleryOverlays.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryOverlays.vue#L268), where it builds and runs; the names it uses without defining them come from that page.

## NotificationCenter

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `store` | `NotificationStore` | required |  |
| `today` | `IsoDate` |  | The day it is, for "Today" and "Yesterday": the real one when left out. |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `action` | `id: string, action: string` | An action of a notification was taken; the notification is marked read first. |

## Texts

It reads the vue-i18n keys `controls.notifications.open`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
