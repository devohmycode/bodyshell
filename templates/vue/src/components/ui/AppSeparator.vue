<script setup lang="ts">
// A thin line between two parts, horizontal or vertical; a horizontal one can carry a word in the
// middle.
// After the catalogue of SIGMA-UI (MIT).
import { Separator } from 'reka-ui'

withDefaults(
  defineProps<{
    orientation?: 'horizontal' | 'vertical'
    /** A word in the middle of a horizontal separator. */
    label?: string
  }>(),
  {
    orientation: 'horizontal',
  },
)
</script>

<template>
  <Separator
    class="separator"
    :class="{ 'separator--labelled': label && orientation === 'horizontal' }"
    :orientation="orientation"
    decorative
  >
    <span v-if="label && orientation === 'horizontal'">{{ label }}</span>
  </Separator>
</template>

<style scoped>
.separator {
  flex: 0 0 auto;
  background: hsl(var(--line));
}

.separator[data-orientation='horizontal'] {
  width: 100%;
  height: 1px;
}

.separator[data-orientation='vertical'] {
  width: 1px;
  min-height: 1em;
  align-self: stretch;
}

/* With a label, the line is drawn on each side of it. */
.separator--labelled[data-orientation='horizontal'] {
  display: flex;
  height: auto;
  align-items: center;
  background: none;
  color: hsl(var(--muted));
  font-size: 0.78rem;
  gap: 10px;
}

.separator--labelled::before,
.separator--labelled::after {
  height: 1px;
  flex: 1;
  background: hsl(var(--line));
  content: '';
}
</style>
