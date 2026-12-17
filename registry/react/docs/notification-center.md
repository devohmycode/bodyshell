# Notification center

A bell that counts the unread notifications and opens their list beside it. The notifications come from a store (lib/notifications.ts) that the application keeps, and a notification can also show as a toast when it comes. `useNotifications` gives a store's notifications to any component.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/notification-center`, or `npx create-bodyshell add notification-center` in a project made by create-bodyshell
- **Import:** `import { NotificationCenter } from "@/components/ui/bodyshell/notification-center"`
- **Brings along:** `button`, `notification-list`, `popover`

## Example

```tsx
{/* The store is the application's; the bell counts its unread notifications. */}
<NotificationCenter store={notificationStore} onAction={act} locale={language} labels={t.ui.notifications} />
```

From [`templates/react/src/pages/gallery/ControlsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/ControlsMore.tsx#L1129), where it builds and runs; the names it uses without defining them come from that page.

## NotificationCenter

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `store` | `NotificationStore` | required |  |
| `onAction` | `(id: string, action: string) => void` |  | An action of a notification was taken; the notification is marked read first. |
| `locale` | `string` |  | The language of the days and times: the browser's when left out. |
| `today` | `IsoDate` |  | The day it is, for "Today" and "Yesterday": the real one when left out. |
| `labels` | `NotificationCenterLabels` | required |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### NotificationCenterLabels

| Field | Type | Description |
| --- | --- | --- |
| `open` | `(unread: number) => string` | Names the bell, with the number of unread notifications. |

## Texts

Its `labels` property takes `open`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
