<script setup lang="ts">
// A button in four looks (primary, outline, ghost, danger) and three sizes, the last for an icon
// alone. It can be a submit or a reset button.
withDefaults(
  defineProps<{
    variant?: 'primary' | 'outline' | 'ghost' | 'danger'
    size?: 'sm' | 'md' | 'icon'
    type?: 'button' | 'submit' | 'reset'
  }>(),
  {
    variant: 'outline',
    size: 'md',
    type: 'button',
  },
)
</script>

<template>
  <button class="btn" :class="[`btn--${variant}`, `btn--${size}`]" :type="type">
    <slot />
  </button>
</template>

<style scoped>
.btn {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  border: 1px solid transparent;
  border-radius: var(--radius);
  font-size: 0.88rem;
  font-weight: 500;
  gap: 8px;
  transition:
    background 120ms ease-out,
    border-color 120ms ease-out,
    translate 120ms ease-out;
  white-space: nowrap;
}

.btn:active:enabled:not([aria-disabled='true'], [aria-haspopup]) {
  opacity: 0.85;
}

@media (prefers-reduced-motion: no-preference) {
  :root:not([data-motion='off'], [data-motion='reduced'])
    .btn:active:enabled:not([aria-disabled='true'], [aria-haspopup]) {
    translate: 0 1px;
  }
}

.btn--md {
  height: 34px;
  padding: 0 14px;
}

.btn--sm {
  height: 28px;
  padding: 0 10px;
  border-radius: var(--radius-sm);
  font-size: 0.8rem;
  gap: 6px;
}

.btn--icon {
  width: 32px;
  height: 32px;
  padding: 0;
}

.btn--primary {
  background: hsl(var(--accent));
  color: hsl(var(--accent-fg));
}

.btn--primary:hover:not(:disabled) {
  background: hsl(var(--accent) / 85%);
}

.btn--outline {
  border-color: hsl(var(--line));
  background: hsl(var(--input) / 70%);
  color: hsl(var(--fg));
}

.btn--outline:hover:not(:disabled) {
  background: hsl(var(--panel) / 90%);
}

.btn--ghost {
  background: transparent;
  color: hsl(var(--fg));
}

.btn--ghost:hover:not(:disabled) {
  background: hsl(var(--fg) / 8%);
}

.btn--danger {
  border-color: hsl(var(--danger) / 35%);
  background: hsl(var(--danger) / 14%);
  color: color-mix(in oklab, hsl(var(--danger)) 70%, hsl(var(--fg)));
}

.btn--danger:hover:not(:disabled) {
  background: hsl(var(--danger) / 18%);
}
</style>
