<script setup lang="ts">
// A grey shape where content will stand, pulsing while it loads: a block of any width, height and
// corner radius.
// After the catalogue of SIGMA-UI (MIT).
defineProps<{
  /** Any CSS length; the block fills its container without one. */
  width?: string
  height?: string
  radius?: string
}>()
</script>

<template>
  <div class="skeleton" aria-hidden="true" :style="{ width, height, borderRadius: radius }" />
</template>

<style scoped>
.skeleton {
  height: 14px;
  border-radius: var(--radius-sm);
  animation: skeleton-pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
  background: hsl(var(--fg) / 12%);
}

@keyframes skeleton-pulse {
  50% {
    opacity: 0.45;
  }
}

@media (prefers-reduced-motion: reduce) {
  .skeleton {
    animation: none;
  }
}
</style>
