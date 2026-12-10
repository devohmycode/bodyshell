<script setup lang="ts">
// A label that changes as the liquid-glass kit's GlassSwap does: text comes in letter by letter, an icon
// rises in as one piece. Each letter comes out of a blur and the dark, an icon out of a soft blur. Nothing
// plays for what is there from the start; under reduced motion the new label fades in.
import { computed, ref, watch } from 'vue'
import { useGlassConfig } from './GlassStage.vue'
import { enterLabel, type SwapTempo } from './shared/glass/motion'

const props = withDefaults(
  defineProps<{
    /** The label as text: it comes in letter by letter. Leave it out to put anything else in the slot. */
    text?: string
    /** What tells one label from the next when it is not text (an icon's name). */
    swapKey?: string
    /** The tempo of the change: the GlassConfig's around, else default; quick plays it in 250 ms. */
    tempo?: SwapTempo
    /** Text rises in as one piece too, as an icon does. */
    whole?: boolean
  }>(),
  {
    text: undefined,
    swapKey: undefined,
    tempo: undefined,
    whole: false,
  },
)

defineSlots<{
  /** The label when it is not text: an icon, for instance, rises in as one piece. */
  default?: () => unknown
}>()

const config = useGlassConfig()
const key = computed(() => props.swapKey ?? props.text ?? '')
const pace = computed(() => props.tempo ?? config.value.tempo ?? 'default')
const letters = computed(() => (props.whole || props.text === undefined ? null : Array.from(props.text)))
const element = ref<HTMLSpanElement | null>(null)
let shown: string | null = null

// A new key makes a new element (see :key below), which plays its entrance once it is on the page.
watch(
  [key, pace],
  ([now, tempo]) => {
    const before = shown
    shown = now
    if (before !== null && before !== now && element.value !== null) enterLabel(element.value, tempo)
  },
  { immediate: true, flush: 'post' },
)
</script>

<template>
  <span :key="key" ref="element" class="glass-swap" data-slot="glass-swap">
    <template v-if="letters !== null">
      <span aria-hidden="true">
        <span v-for="(letter, index) in letters" :key="index" class="glass-swap__letter" data-glass-letter="">{{
          letter
        }}</span>
      </span>
      <span class="glass-swap__text">{{ text }}</span>
    </template>
    <template v-else-if="text !== undefined">{{ text }}</template>
    <slot v-else />
  </span>
</template>

<style scoped>
.glass-swap {
  display: inline-flex;
  align-items: center;
}

.glass-swap__letter {
  display: inline-block;
  white-space: pre;
}

/* Read by a screen reader, not shown. */
.glass-swap__text {
  position: absolute;
  overflow: hidden;
  width: 1px;
  height: 1px;
  padding: 0;
  border: 0;
  margin: -1px;
  clip-path: inset(50%);
  white-space: nowrap;
}
</style>
