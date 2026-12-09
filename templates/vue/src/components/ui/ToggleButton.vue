<script setup lang="ts">
// A button that stays pressed: it holds a label or an icon, and its look shows whether it is on or
// off.
// After the catalogue of SIGMA-UI (MIT).
import { Toggle } from 'reka-ui'

withDefaults(
  defineProps<{
    /** Names the button when it holds an icon alone. */
    label?: string
    size?: 'sm' | 'md' | 'icon'
    disabled?: boolean
  }>(),
  {
    size: 'md',
  },
)

/** Whether the button is pressed. */
const model = defineModel<boolean>({ required: true })
</script>

<template>
  <Toggle v-model="model" class="toggle" :class="`toggle--${size}`" :aria-label="label" :disabled="disabled">
    <slot />
  </Toggle>
</template>

<style scoped>
.toggle {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius);
  background: hsl(var(--input) / 70%);
  color: hsl(var(--fg));
  font-size: 0.88rem;
  font-weight: 500;
  gap: 8px;
  transition:
    background 0.15s ease-out,
    border-color 0.15s ease-out;
  white-space: nowrap;
}

.toggle--md {
  height: 34px;
  padding: 0 14px;
}

.toggle--sm {
  height: 28px;
  padding: 0 10px;
  border-radius: var(--radius-sm);
  font-size: 0.8rem;
  gap: 6px;
}

.toggle--icon {
  width: 32px;
  height: 32px;
  padding: 0;
}

.toggle:hover:not(:disabled) {
  background: hsl(var(--panel) / 90%);
}

/* Pressed: the accent tints the button and rings it, so that the state does
   not rest on a tint alone. */
.toggle[data-state='on'] {
  border-color: hsl(var(--accent));
  background: hsl(var(--accent) / 24%);
  box-shadow: inset 0 0 0 1px hsl(var(--accent));
}
</style>
