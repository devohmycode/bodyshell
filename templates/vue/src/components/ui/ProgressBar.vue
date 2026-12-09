<script setup lang="ts">
// How far something is: a bar that fills from side to side, or runs on without end while the amount
// is unknown (`modelValue` null).
// After the catalogue of SIGMA-UI (MIT).
import { ProgressIndicator, ProgressRoot } from 'reka-ui'
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    /** From 0 to `max`; `null` while the amount is not known. */
    modelValue: number | null
    max?: number
    label: string
  }>(),
  {
    max: 100,
  },
)

const width = computed(() => {
  if (props.modelValue === null) return undefined
  const share = props.max > 0 ? props.modelValue / props.max : 0
  return `${Math.min(1, Math.max(0, share)) * 100}%`
})
</script>

<template>
  <ProgressRoot class="progress" :model-value="modelValue" :max="max" :aria-label="label">
    <ProgressIndicator class="progress__bar" :style="{ width }" />
  </ProgressRoot>
</template>

<style scoped>
.progress {
  position: relative;
  overflow: hidden;
  width: 100%;
  min-width: 60px;
  height: 8px;
  border-radius: 999px;
  background: hsl(var(--fg) / 12%);
}

.progress__bar {
  height: 100%;
  border-radius: inherit;
  background: hsl(var(--accent));
  transition: width 0.2s ease-out;
}

.progress__bar[data-state='indeterminate'] {
  width: 40%;
  animation: progress-slide 1.4s ease-in-out infinite;
}

@keyframes progress-slide {
  from {
    transform: translateX(-100%);
  }

  to {
    transform: translateX(250%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .progress__bar {
    transition: none;
  }

  .progress__bar[data-state='indeterminate'] {
    width: 100%;
    animation: none;
    opacity: 0.5;
  }
}
</style>
