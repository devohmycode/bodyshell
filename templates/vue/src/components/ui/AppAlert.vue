<script setup lang="ts">
// A message set in the page: an icon, a title, a line of text and actions, in four tones
// (information, success, warning, danger). A warning or an error interrupts a screen reader.
// After the catalogue of SIGMA-UI (MIT).
import { CircleAlert, CircleCheck, Info, TriangleAlert } from '@lucide/vue'
import type { Component } from 'vue'

withDefaults(
  defineProps<{
    title?: string
    variant?: 'info' | 'success' | 'warning' | 'danger'
    /** Replaces the icon of the variant. */
    icon?: Component
  }>(),
  {
    variant: 'info',
  },
)

const ICONS = {
  info: Info,
  success: CircleCheck,
  warning: TriangleAlert,
  danger: CircleAlert,
}
</script>

<template>
  <!-- A warning or an error interrupts a screen reader; the rest waits its turn. -->
  <div
    class="alert"
    :class="`alert--${variant}`"
    :role="variant === 'danger' || variant === 'warning' ? 'alert' : 'status'"
  >
    <component :is="icon ?? ICONS[variant]" class="alert__icon" :size="17" aria-hidden="true" />
    <div class="alert__text">
      <p v-if="title" class="alert__title">{{ title }}</p>
      <div v-if="$slots.default" class="alert__description">
        <slot />
      </div>
    </div>
    <div v-if="$slots.actions" class="alert__actions">
      <slot name="actions" />
    </div>
  </div>
</template>

<style scoped>
.alert {
  --alert-tone: var(--accent);

  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  padding: 12px 14px;
  border: 1px solid hsl(var(--alert-tone) / 40%);
  border-radius: var(--radius);
  background: hsl(var(--alert-tone) / 10%);
  color: hsl(var(--fg));
  gap: 12px;
}

.alert--info {
  border-color: hsl(var(--line));
  background: hsl(var(--input) / 70%);
}

.alert--success {
  --alert-tone: var(--success);
}

.alert--warning {
  --alert-tone: var(--warning);
}

.alert--danger {
  --alert-tone: var(--danger);
}

.alert__icon {
  flex: 0 0 auto;
  margin-top: 1px;
  color: color-mix(in srgb, hsl(var(--alert-tone)) 75%, hsl(var(--fg)));
}

.alert--info .alert__icon {
  color: hsl(var(--icon));
}

/* The text keeps a readable width: in a narrow place, the actions go under it. */
.alert__text {
  display: flex;
  min-width: 0;
  flex: 1 1 200px;
  flex-direction: column;
  gap: 3px;
}

.alert__title {
  margin: 0;
  font-size: 0.9rem;
  font-weight: 600;
}

/* A little darker than the secondary text, which a tint would wash out. */
.alert__description {
  color: color-mix(in srgb, hsl(var(--muted)) 75%, hsl(var(--fg)));
  font-size: 0.86rem;
  line-height: 1.5;
}

.alert__actions {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  margin-left: auto;
  gap: 8px;
}
</style>
