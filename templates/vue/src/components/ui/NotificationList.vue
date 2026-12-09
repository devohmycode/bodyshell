<script setup lang="ts">
// The notifications received, grouped by day with the newest first: each with its icon, its time,
// its text and its actions. The unread ones stand out; each can be marked read or unread, or removed,
// and "Mark all as read" clears the count. Taking an action marks the notification read.
import { CheckCheck, Circle, CircleAlert, CircleCheck, CircleDot, Info, X } from '@lucide/vue'
import { computed, useId } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/ui/AppButton.vue'
import { type IsoDate, today as realToday } from './shared/dates'
import { dayHeading, groupByDay, type NotificationItem, notificationTime, unreadCount } from './shared/notifications'

const props = defineProps<{
  items: NotificationItem[]
  /** The day it is, for "Today" and "Yesterday": the real one when left out. */
  today?: IsoDate
}>()

const emit = defineEmits<{
  markRead: [id: string, read: boolean]
  markAllRead: []
  remove: [id: string]
  /** An action of a notification was taken; the notification is marked read first. */
  action: [id: string, action: string]
}>()

const { t, locale } = useI18n()
const id = useId()

const ICONS = { info: Info, success: CircleCheck, danger: CircleAlert }

const groups = computed(() => groupByDay(props.items))
const day = computed(() => props.today ?? realToday())

function act(item: NotificationItem, action: string) {
  emit('markRead', item.id, true)
  emit('action', item.id, action)
}
</script>

<template>
  <section class="notifications" :aria-labelledby="`${id}-title`">
    <header class="notifications__head">
      <h2 :id="`${id}-title`" class="notifications__title">{{ t('controls.notifications.title') }}</h2>
      <AppButton variant="ghost" size="sm" :disabled="unreadCount(items) === 0" @click="emit('markAllRead')">
        <CheckCheck :size="14" />
        {{ t('controls.notifications.markAllRead') }}
      </AppButton>
    </header>
    <p v-if="groups.length === 0" class="notifications__empty">{{ t('controls.notifications.empty') }}</p>
    <section
      v-for="group in groups"
      :key="group.day"
      class="notifications__day"
      :aria-labelledby="`${id}-${group.day}`"
    >
      <h3 :id="`${id}-${group.day}`" class="notifications__heading">{{ dayHeading(group.day, day, locale) }}</h3>
      <ul class="notifications__list">
        <li
          v-for="item in group.items"
          :key="item.id"
          class="notification"
          :class="[`notification--${item.tone}`, { 'notification--unread': !item.read }]"
        >
          <component :is="ICONS[item.tone]" :size="16" aria-hidden="true" class="notification__icon" />
          <div class="notification__body">
            <p class="notification__title">
              {{ item.title
              }}<span v-if="!item.read" class="notification__unread">, {{ t('controls.notifications.unread') }}</span>
            </p>
            <p v-if="item.body" class="notification__text">{{ item.body }}</p>
            <time class="notification__time" :datetime="new Date(item.at).toISOString()">{{
              notificationTime(item.at, locale)
            }}</time>
            <div v-if="item.actions?.length" class="notification__actions">
              <AppButton v-for="action in item.actions" :key="action.id" size="sm" @click="act(item, action.id)">
                {{ action.label }}
              </AppButton>
            </div>
          </div>
          <div class="notification__tools">
            <AppButton
              variant="ghost"
              size="icon"
              class="notification__tool"
              :aria-label="item.read ? t('controls.notifications.markUnread') : t('controls.notifications.markRead')"
              :title="item.read ? t('controls.notifications.markUnread') : t('controls.notifications.markRead')"
              @click="emit('markRead', item.id, !item.read)"
            >
              <Circle v-if="item.read" :size="14" />
              <CircleDot v-else :size="14" class="notification__dot" />
            </AppButton>
            <AppButton
              variant="ghost"
              size="icon"
              class="notification__tool"
              :aria-label="t('controls.notifications.remove', { title: item.title })"
              :title="t('controls.notifications.remove', { title: item.title })"
              @click="emit('remove', item.id)"
            >
              <X :size="14" />
            </AppButton>
          </div>
        </li>
      </ul>
    </section>
  </section>
</template>

<style scoped>
.notifications {
  display: grid;
  gap: 8px;
}

.notifications__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.notifications__title {
  margin: 0;
  font-size: 0.9rem;
  font-weight: 600;
}

.notifications__empty {
  margin: 0;
  padding: 24px 0;
  color: hsl(var(--muted));
  font-size: 0.86rem;
  text-align: center;
}

.notifications__day {
  display: grid;
  gap: 4px;
}

.notifications__heading {
  margin: 0;
  padding: 0 8px;
  color: hsl(var(--muted));
  font-size: 0.74rem;
  font-weight: 500;
}

.notifications__list {
  display: grid;
  margin: 0;
  padding: 0;
  gap: 4px;
  list-style: none;
}

.notification {
  display: flex;
  padding: 8px;
  border-radius: var(--radius);
  gap: 10px;
}

.notification--unread {
  background: hsl(var(--accent) / 9%);
}

.notification__icon {
  flex: 0 0 auto;
  margin-top: 2px;
  color: hsl(var(--accent));
}

.notification--success .notification__icon {
  color: hsl(var(--success));
}

.notification--danger .notification__icon {
  color: hsl(var(--danger));
}

.notification__body {
  display: grid;
  flex: 1;
  min-width: 0;
  gap: 2px;
}

.notification__title,
.notification__text {
  margin: 0;
  overflow-wrap: anywhere;
}

.notification__title {
  font-size: 0.86rem;
}

.notification--unread .notification__title {
  font-weight: 600;
}

/* Said to screen readers only: the bold title shows it. */
.notification__unread {
  position: absolute;
  overflow: hidden;
  width: 1px;
  height: 1px;
  clip-path: inset(50%);
  white-space: nowrap;
}

.notification__text,
.notification__time {
  color: hsl(var(--muted));
  font-size: 0.76rem;
}

.notification__time {
  font-variant-numeric: tabular-nums;
}

.notification__actions {
  display: flex;
  flex-wrap: wrap;
  margin-top: 4px;
  gap: 6px;
}

.notification__tools {
  display: flex;
  flex: 0 0 auto;
  align-items: flex-start;
  gap: 2px;
}

.notification__tool {
  width: 26px;
  height: 26px;
  color: hsl(var(--muted));
}

.notification__dot {
  color: hsl(var(--accent));
}
</style>
