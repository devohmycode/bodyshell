<script setup lang="ts">
// One body of glass in a GlassButtonGroup: the items inside it swell, follow and light as one piece. Inverse
// glass takes the text colour, surface glass the card's, clear glass the stage's tint.
import type { Material } from './shared/glass/parts/button-group'

withDefaults(
  defineProps<{
    /** The body's glass: inverse (the text colour), surface (the card's, default) or clear. */
    material?: Material
  }>(),
  {
    material: 'surface',
  },
)

defineSlots<{
  /** Its items: GlassButtonGroupItem. */
  default?: () => unknown
}>()
</script>

<template>
  <div class="glass-body" :class="`glass-body--${material}`" data-glass-body="" :data-material="material">
    <slot />
  </div>
</template>

<style scoped>
.glass-body {
  display: inline-flex;
  height: 40px;
  align-items: center;
  padding: 4px;
  border-radius: 999px;
  touch-action: none;
  transform-origin: center;
  user-select: none;
}

.glass-body--inverse {
  color: hsl(var(--panel));
}

.glass-body--surface {
  color: hsl(var(--fg));
}

/* Clear glass: its text is light over a dark picture (data-tone, set by the glass). */
.glass-body--clear,
.glass-body--clear[data-tone='dark'] {
  color: hsl(var(--fg));
}

.glass-body--clear[data-tone='light'] {
  color: hsl(var(--bg));
}

:root.dark .glass-body--clear[data-tone='dark'] {
  color: hsl(var(--bg));
}

:root.dark .glass-body--clear[data-tone='light'] {
  color: hsl(var(--fg));
}

/* Before the first picture, and without WebGL2: plain colours. */
[data-glass='css'] .glass-body--inverse,
[data-glass='wait'] .glass-body--inverse {
  background: hsl(var(--fg));
}

[data-glass='css'] .glass-body--surface,
[data-glass='wait'] .glass-body--surface {
  background: hsl(var(--panel));
}

[data-glass='css'] .glass-body--clear,
[data-glass='wait'] .glass-body--clear {
  backdrop-filter: blur(6px);
  background: hsl(var(--bg) / 60%);
}
</style>
