<script setup lang="ts">
// A glass button that turns its GlassStage behind a wave of colour. While its action runs the stage leans in
// towards the button (1.5 s at least); when it is done the stage is struck further in, `turn` lets the page
// change what the stage shows, and a ring of colour opens from under the button with the new page behind it,
// bending and blurring the picture as it passes and leaving its colour on the edges. Through a template ref
// it turns the stage from a side too. Under reduced motion, or without WebGL2, the page simply changes. Values
// from the liquid-glass kit (glass-sweep.ts) and, for the wave, Distortion Waves by Jakub Antalik (MIT; see
// shared/glass/sweep.ts).
import { onBeforeUnmount, onMounted, ref, useAttrs } from 'vue'
import { useGlassStage } from './GlassStage.vue'
import type { Rgb } from './shared/glass/lens'
import { type GlassSweepColors, type GlassSweepFrom, sleep, SweepPart } from './shared/glass/parts/sweep'

export type { GlassSweepColors, GlassSweepFrom } from './shared/glass/parts/sweep'

const props = withDefaults(
  defineProps<{
    /** The work the button starts: the stage leans in until it settles (a rejection lets the stage go). */
    onAction?: () => unknown
    /** The wave's colours: deep, vivid, light, pale (any CSS colour or theme token); the kit's own palette by default. */
    colors?: GlassSweepColors
    type?: 'button' | 'submit' | 'reset'
  }>(),
  {
    onAction: undefined,
    colors: undefined,
    type: 'button',
  },
)

const emit = defineEmits<{
  /** The work is done: change what the stage shows now, and the wave uncovers it. */
  turn: []
  /** The wave has crossed. */
  settled: []
}>()

defineSlots<{
  /** The label: a GlassSwap changes it letter by letter. */
  default?: () => unknown
}>()

// What the page sets on the component goes to its button, as on a button of its own.
defineOptions({ inheritAttrs: false })

const attrs = useAttrs()
const stage = useGlassStage()
const element = ref<HTMLButtonElement | null>(null)
const wrap = ref<HTMLSpanElement | null>(null)
const busy = ref(false)
let part: SweepPart | null = null
let remove = () => {}

onMounted(() => {
  if (element.value === null || wrap.value === null) return
  part = new SweepPart(stage, element.value, wrap.value)
  remove = stage.add(part)
})

onBeforeUnmount(() => {
  remove()
  part?.dispose()
  part = null
})

/** The colours as the lens takes them. */
function resolve(list: GlassSweepColors | undefined): readonly [Rgb, Rgb, Rgb, Rgb] | null {
  return list
    ? [stage.color(list[0]).rgb, stage.color(list[1]).rgb, stage.color(list[2]).rgb, stage.color(list[3]).rgb]
    : null
}

// The part changes the page, then takes its picture after awaiting the page's fonts: Vue has updated the page
// by then, as it does in a microtask.
function run(from: GlassSweepFrom, change: () => void, work: Promise<unknown>, list: GlassSweepColors | undefined) {
  const made = part
  if (!made || made.busy) return Promise.resolve()
  busy.value = true
  return made.turn(from, resolve(list), change, work).finally(() => {
    busy.value = false
  })
}

/** Whether the page or a turn under way keeps the button from starting one (read at each render). */
const blocked = () => busy.value || attrs['aria-disabled'] === true || attrs['aria-disabled'] === 'true'
const ariaDisabled = () => (blocked() ? true : (attrs['aria-disabled'] as boolean | 'true' | 'false' | undefined))

function press() {
  if (blocked()) return
  const work = Promise.resolve().then(() => props.onAction?.())
  run('center', () => emit('turn'), work, props.colors)
    .then(() => emit('settled'))
    .catch(() => {})
}

/**
 * Turns the stage: it leans in towards `from` while `work` runs (a promise, or milliseconds; 1.5 s at least),
 * then `change` shows the new page and the wave uncovers it. Resolves once the wave has crossed.
 */
function turn(options: {
  readonly from: GlassSweepFrom
  readonly change: () => void
  readonly work?: Promise<unknown> | number
  readonly colors?: GlassSweepColors
}): Promise<void> {
  const { from, change, work = 0, colors } = options
  return run(from, change, typeof work === 'number' ? sleep(work) : work, colors).catch(() => {})
}

defineExpose({ turn })
</script>

<template>
  <span ref="wrap" class="glass-sweep" data-glass-skip="">
    <button
      v-bind="$attrs"
      ref="element"
      :type="type"
      class="glass-sweep__button"
      :aria-disabled="ariaDisabled()"
      data-slot="glass-sweep"
      @click="press"
    >
      <slot />
    </button>
  </span>
</template>

<style scoped>
.glass-sweep {
  position: relative;
  z-index: 2;
  display: inline-block;
}

.glass-sweep__button {
  display: inline-flex;
  height: 48px;
  align-items: center;
  padding: 0 22px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: hsl(var(--fg));
  cursor: pointer;
  font-size: 15px;
  font-weight: 600;
  gap: 8px;
  line-height: 1;
  outline: none;
  touch-action: none;
  transform-origin: center;
}

.glass-sweep__button:focus-visible {
  outline: 2px solid hsl(var(--accent) / 70%);
  outline-offset: 2px;
}

.glass-sweep__button[aria-disabled='true'] {
  cursor: default;
}

.glass-sweep__button:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.glass-sweep__button :deep(svg) {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}

[data-glass='css'] .glass-sweep__button {
  background: hsl(var(--bg) / 60%);
  box-shadow: 0 0 0 1px hsl(var(--fg) / 10%);
}

[data-glass='wait'] .glass-sweep__button {
  background: hsl(var(--bg) / 60%);
}
</style>
