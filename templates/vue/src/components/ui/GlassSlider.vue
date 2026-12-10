<script setup lang="ts">
// A slider whose thumb is liquid glass: a small pill at rest that opens into a wide lens while held and
// stretches as it moves. Drag it, click the track to jump, or use the arrow keys (a native range input).
// Sizes and optics are the liquid-glass kit's (controls/glass: physics.ts, RangeSlider.tsx).
import { computed, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { useGlassStage } from './GlassStage.vue'
import { clamp } from './shared/glass/motion'
import { SliderPart } from './shared/glass/parts/slider'

const props = withDefaults(
  defineProps<{
    /** What the slider sets, shown over it. */
    label: string
    /** The value, when the page holds it (v-model). */
    modelValue?: number
    /** The value at first, when the slider holds it. */
    defaultValue?: number
    min?: number
    max?: number
    step?: number
    /** The filled part's colour: a theme token by default (`hsl(var(--accent))`). */
    color?: string
    id?: string
    disabled?: boolean
    /** Passed to the range input. */
    ariaDescribedby?: string
  }>(),
  {
    modelValue: undefined,
    defaultValue: undefined,
    min: 0,
    max: 100,
    step: 1,
    color: 'hsl(var(--accent))',
    id: undefined,
    disabled: false,
    ariaDescribedby: undefined,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: number]
}>()

defineSlots<{
  /** An icon before the track. */
  start?: () => unknown
  /** An icon after the track. */
  end?: () => unknown
}>()

const stage = useGlassStage()
const track = ref<HTMLDivElement | null>(null)
const input = ref<HTMLInputElement | null>(null)
const own = ref(props.defaultValue ?? props.min)
const current = computed(() => clamp(props.modelValue ?? own.value, props.min, props.max))
const fraction = computed(() => (props.max > props.min ? (current.value - props.min) / (props.max - props.min) : 0))
const generated = useId()
const controlId = computed(() => props.id ?? generated)
let part: SliderPart | null = null
let remove = () => {}

function change(next: number) {
  const rounded = Math.round(next / props.step) * props.step
  if (props.modelValue === undefined) own.value = rounded
  emit('update:modelValue', rounded)
}

function sync() {
  if (!part) return
  Object.assign(part, {
    min: props.min,
    max: props.max,
    stepSize: props.step,
    color: props.color,
    target: fraction.value,
  })
  stage.repaint = true
  stage.mark()
}

onMounted(() => {
  if (track.value === null || input.value === null) return
  part = new SliderPart(stage, track.value, input.value, fraction.value)
  part.onValue = change
  remove = stage.add(part)
  sync()
})

onBeforeUnmount(() => {
  remove()
  part?.dispose()
  part = null
})

watch([() => props.min, () => props.max, () => props.step, () => props.color, fraction], sync)

function onInput(event: Event) {
  change(Number((event.target as HTMLInputElement).value))
}
</script>

<template>
  <div class="glass-slider" data-slot="glass-slider" data-glass-skip="">
    <div class="glass-slider__head">
      <label :for="controlId">{{ label }}</label>
      <output class="glass-slider__value" :for="controlId">{{ current }}</output>
    </div>
    <div class="glass-slider__row">
      <slot name="start" />
      <div ref="track" class="glass-slider__track">
        <input
          :id="controlId"
          ref="input"
          class="glass-slider__input"
          type="range"
          :min="min"
          :max="max"
          :step="step"
          :value="current"
          :disabled="disabled"
          :aria-describedby="ariaDescribedby"
          :style="{ accentColor: color }"
          @input="onInput"
        />
      </div>
      <slot name="end" />
    </div>
  </div>
</template>

<style scoped>
.glass-slider {
  position: relative;
  z-index: 2;
  display: flex;
  width: 280px;
  max-width: 100%;
  flex-direction: column;
  gap: 8px;
}

.glass-slider__head {
  display: flex;
  justify-content: space-between;
  padding: 0 4px;
  color: hsl(var(--fg));
  font-size: 13px;
  font-weight: 500;
  line-height: 1.25;
}

.glass-slider__value {
  color: hsl(var(--muted));
  font-variant-numeric: tabular-nums;
}

.glass-slider__row {
  display: flex;
  align-items: center;
  color: hsl(var(--muted));
  gap: 16px;
}

.glass-slider__row > :deep(svg) {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}

.glass-slider__track {
  position: relative;
  height: 33.5px;
  flex: 1;
  border-radius: 999px;
  cursor: grab;
  touch-action: pan-y;
}

.glass-slider__track:active {
  cursor: grabbing;
}

.glass-slider__track:has(input:focus-visible) {
  outline: 2px solid hsl(var(--accent) / 70%);
  outline-offset: 4px;
}

.glass-slider__input {
  position: absolute;
  width: 100%;
  height: 100%;
  margin: 0;
  inset: 0;
  opacity: 0;
  pointer-events: none;
}

/* The range input itself shows before the first picture and without WebGL2. */
[data-glass='css'] .glass-slider__input,
[data-glass='wait'] .glass-slider__input {
  opacity: 1;
  pointer-events: auto;
}

.glass-slider__input:focus-visible {
  outline: none;
}
</style>
