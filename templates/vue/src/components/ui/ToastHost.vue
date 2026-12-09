<script setup lang="ts">
// The short notices that appear over the page to say something happened: information, success, a
// warning or an error, each with an icon, an optional action and a close button. They stack, slide in
// and vanish after a few seconds, unless the pointer or the focus rests on one. They never take the
// focus, and a screen reader hears them.
import { watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from '@lucide/vue'
import { useToasts } from '@/composables/useToasts'

const { t } = useI18n()

const { toasts, dismiss, pause, resume, runAction } = useToasts()

const icons = {
  info: Info,
  success: CircleCheck,
  warning: TriangleAlert,
  danger: CircleAlert,
}

// A toast waits while the pointer is over it or the focus is in it, and goes on once both have left.
const holds = new Map<number, Set<'pointer' | 'focus'>>()

function hold(id: number, reason: 'pointer' | 'focus') {
  const reasons = holds.get(id) ?? new Set()
  reasons.add(reason)
  holds.set(id, reasons)
  pause(id)
}

function release(id: number, reason: 'pointer' | 'focus') {
  const reasons = holds.get(id)
  reasons?.delete(reason)
  if (reasons?.size) return
  holds.delete(id)
  resume(id)
}

// A toast closed while held never sees the pointer or the focus leave.
watch(toasts, (list) => {
  for (const id of holds.keys()) {
    if (!list.some((toast) => toast.id === id)) holds.delete(id)
  }
})

function onFocusOut(event: FocusEvent, id: number) {
  const toast = event.currentTarget as HTMLElement
  if (!toast.contains(event.relatedTarget as Node | null)) release(id, 'focus')
}
</script>

<template>
  <div class="toasts" role="status" aria-live="polite">
    <TransitionGroup name="toast">
      <div
        v-for="toast in toasts"
        :key="toast.id"
        class="toast"
        :class="`toast--${toast.tone}`"
        @pointerenter="hold(toast.id, 'pointer')"
        @pointerleave="release(toast.id, 'pointer')"
        @focusin="hold(toast.id, 'focus')"
        @focusout="onFocusOut($event, toast.id)"
      >
        <component :is="icons[toast.tone]" class="toast__icon" :size="17" aria-hidden="true" />
        <p class="toast__text">{{ toast.text }}</p>
        <button v-if="toast.action" class="toast__action" type="button" @click="runAction(toast)">
          {{ toast.action.label }}
        </button>
        <button class="toast__close" type="button" :aria-label="t('common.close')" @click="dismiss(toast.id)">
          <X :size="14" />
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.toasts {
  position: fixed;
  z-index: 95;
  right: 16px;
  bottom: 16px;
  display: flex;
  width: min(360px, calc(100% - 32px));
  flex-direction: column;
  gap: 8px;
  pointer-events: none;
}

.toast {
  display: flex;
  align-items: center;
  padding: 10px 12px;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius);
  backdrop-filter: blur(24px);
  background: hsl(var(--panel) / 92%);
  box-shadow: var(--shadow);
  color: hsl(var(--fg));
  gap: 10px;
  pointer-events: auto;
}

.toast__icon {
  flex: 0 0 auto;
  color: hsl(var(--icon));
}

.toast--success .toast__icon {
  color: hsl(var(--success));
}

.toast--warning .toast__icon {
  color: hsl(var(--warning));
}

.toast--danger .toast__icon {
  color: hsl(var(--danger));
}

.toast__action {
  flex: 0 0 auto;
  padding: 3px 10px;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius-sm);
  background: hsl(var(--input) / 70%);
  color: hsl(var(--fg));
  font-size: 0.82rem;
  font-weight: 500;
}

.toast__action:hover {
  background: hsl(var(--fg) / 8%);
}

.toast__text {
  flex: 1;
  margin: 0;
  font-size: 0.88rem;
}

.toast__close {
  display: grid;
  width: 24px;
  height: 24px;
  flex: 0 0 auto;
  padding: 0;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: hsl(var(--muted));
  place-items: center;
}

.toast__close:hover {
  background: hsl(var(--fg) / 8%);
}

.toast-enter-active,
.toast-leave-active {
  transition:
    opacity 0.2s ease-out,
    transform 0.2s ease-out;
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(8px);
}

@media (prefers-reduced-motion: reduce) {
  .toast-enter-active,
  .toast-leave-active {
    transition: none;
  }
}
</style>
