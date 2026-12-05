// The notifications of a store (notifications.ts), for a component to draw: they follow the store
// while the component lives.
import { onScopeDispose, shallowRef, type ShallowRef } from 'vue'
import type { NotificationItem, NotificationStore } from './notifications'

export function useNotifications(store: NotificationStore): ShallowRef<NotificationItem[]> {
  const items = shallowRef(store.getItems())
  const leave = store.subscribe(() => {
    items.value = store.getItems()
  })
  onScopeDispose(leave)
  return items
}
