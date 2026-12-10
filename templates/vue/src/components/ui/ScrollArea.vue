<script setup lang="ts">
// A region that scrolls under thin bars of the theme, shown on hover, while scrolling or always. It
// scrolls past a set height, and with a label the keyboard can reach it.
// After the catalogue of SIGMA-UI (MIT).
import { ScrollAreaCorner, ScrollAreaRoot, ScrollAreaScrollbar, ScrollAreaThumb, ScrollAreaViewport } from 'reka-ui'

withDefaults(
  defineProps<{
    /** Any CSS length; past it, the content scrolls. */
    maxHeight?: string
    /** Names the area for a screen reader, and lets the keyboard reach it to scroll. */
    label?: string
    /** When the scrollbars show: on hover, while scrolling, or always. */
    type?: 'hover' | 'scroll' | 'always' | 'auto'
  }>(),
  {
    type: 'hover',
  },
)
</script>

<template>
  <ScrollAreaRoot class="scroll" :type="type">
    <ScrollAreaViewport
      class="scroll__viewport"
      :style="{ maxHeight }"
      :role="label ? 'region' : undefined"
      :aria-label="label"
      :tabindex="label ? 0 : undefined"
    >
      <slot />
    </ScrollAreaViewport>
    <ScrollAreaScrollbar class="scroll__bar" orientation="vertical">
      <ScrollAreaThumb class="scroll__thumb" />
    </ScrollAreaScrollbar>
    <ScrollAreaScrollbar class="scroll__bar" orientation="horizontal">
      <ScrollAreaThumb class="scroll__thumb" />
    </ScrollAreaScrollbar>
    <ScrollAreaCorner />
  </ScrollAreaRoot>
</template>

<style scoped>
.scroll {
  position: relative;
  overflow: hidden;
}

/* The viewport and the scrollbars are drawn by nested parts that the scope
   does not reach: `:deep` styles them from the area's root. */
.scroll :deep(.scroll__viewport) {
  width: 100%;
  height: 100%;
  border-radius: inherit;
}

.scroll :deep(.scroll__viewport:focus-visible) {
  outline: 2px solid hsl(var(--accent) / 70%);
  outline-offset: -2px;
}

.scroll :deep(.scroll__bar) {
  display: flex;
  padding: 2px;
  touch-action: none;
  user-select: none;
}

.scroll :deep(.scroll__bar[data-orientation='vertical']) {
  width: 10px;
}

.scroll :deep(.scroll__bar[data-orientation='horizontal']) {
  height: 10px;
  flex-direction: column;
}

.scroll :deep(.scroll__thumb) {
  position: relative;
  flex: 1;
  border-radius: 999px;
  background: hsl(var(--fg) / 28%);
}

.scroll :deep(.scroll__thumb:hover) {
  background: hsl(var(--fg) / 42%);
}
</style>
