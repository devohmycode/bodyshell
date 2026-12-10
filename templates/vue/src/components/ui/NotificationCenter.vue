<script setup lang="ts">
// A bell that counts the unread notifications and opens their list beside it. The notifications
// come from a store (shared/notifications.ts) that the application keeps, and a notification can
// also show as a toast when it comes.
import { Bell } from '@lucide/vue'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/ui/AppButton.vue'
import AppPopover from '@/components/ui/AppPopover.vue'
import NotificationList from '@/components/ui/NotificationList.vue'
import type { IsoDate } from './shared/dates'
import { badgeText, type NotificationStore, unreadCount } from './shared/notifications'
import { useNotifications } from './shared/use-notifications'

const props = defineProps<{
  store: NotificationStore
  /** The day it is, for "Today" and "Yesterday": the real one when left out. */
  today?: IsoDate
}>()

const emit = defineEmits<{
  /** An action of a notification was taken; the notification is marked read first. */
  action: [id: string, action: string]
}>()

const { t } = useI18n()
const items = useNotifications(props.store)
const unread = computed(() => unreadCount(items.value))
</script>

<template>
  <AppPopover align="end" width="360px">
    <AppButton
      variant="ghost"
      size="icon"
      class="notification-center"
      :aria-label="t('controls.notifications.open', unread)"
    >
      <Bell :size="17" />
      <span v-if="unread > 0" class="notification-center__badge" aria-hidden="true">{{ badgeText(unread) }}</span>
    </AppButton>
    <template #content>
      <NotificationList
        class="notification-center__list"
        :items="items"
        :today="today"
        @mark-read="store.markRead"
        @mark-all-read="store.markAllRead"
        @remove="store.remove"
        @action="(id, action) => emit('action', id, action)"
      />
    </template>
  </AppPopover>
</template>

<style scoped>
.notification-center {
  position: relative;
}

.notification-center__badge {
  position: absolute;
  top: -2px;
  right: -2px;
  display: grid;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: 999px;
  background: hsl(var(--accent));
  color: hsl(var(--accent-fg));
  font-size: 0.62rem;
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  line-height: 1;
  place-items: center;
}
</style>

<!-- Not scoped: the list is drawn in the popover's portal. -->
<style>
.notification-center__list {
  max-height: min(512px, 70vh);
  overflow-y: auto;
}
</style>
