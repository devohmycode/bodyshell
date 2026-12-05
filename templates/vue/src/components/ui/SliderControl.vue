<script setup lang="ts">
// A slider to pick a number between two bounds, by steps: a track filled up to the thumb.
import { computed } from 'vue'

const props = defineProps<{
  modelValue: number
  min: number
  max: number
  step: number
  label: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: number]
}>()

const fill = computed(() => {
  const span = props.max - props.min
  if (span === 0) return '0%'
  return `${((props.modelValue - props.min) / span) * 100}%`
})

function onInput(event: Event) {
  emit('update:modelValue', Number((event.target as HTMLInputElement).value))
}
</script>

<template>
  <input
    class="slider"
    type="range"
    :min="min"
    :max="max"
    :step="step"
    :value="modelValue"
    :aria-label="label"
    :style="{ '--fill': fill }"
    @input="onInput"
  >
</template>

<style scoped>
.slider {
  width: 210px;
  height: 18px;
  margin: 0;
  appearance: none;
  background: transparent;
}

.slider::-webkit-slider-runnable-track {
  height: 4px;
  border-radius: 999px;
  background: linear-gradient(
    to right,
    hsl(var(--accent)) var(--fill),
    hsl(var(--line)) var(--fill)
  );
}

.slider::-webkit-slider-thumb {
  width: 16px;
  height: 16px;
  margin-top: -6px;
  border: 2px solid hsl(var(--accent));
  border-radius: 50%;
  appearance: none;
  background: hsl(var(--bg));
  box-shadow: 0 0 0 3px hsl(var(--bg) / 80%);
}

.slider::-moz-range-track {
  height: 4px;
  border: 0;
  border-radius: 999px;
  background: hsl(var(--line));
}

.slider::-moz-range-progress {
  height: 4px;
  border-radius: 999px;
  background: hsl(var(--accent));
}

.slider::-moz-range-thumb {
  width: 14px;
  height: 14px;
  border: 2px solid hsl(var(--accent));
  border-radius: 50%;
  background: hsl(var(--bg));
}
</style>
