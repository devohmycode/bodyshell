<script setup lang="ts">
// A small glass badge whose word flows through the lens, looping leftwards with a dot between each pass.
// It lies in what the stage shows (not over it): under its glass, the badge colour over the picture, then
// the word. Pointing at its parent speeds the word up. Values from the liquid-glass kit (glass-badge.tsx).
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useGlassStage } from './GlassStage.vue'
import { BadgePart } from './shared/glass/parts/badge'

const props = withDefaults(
  defineProps<{
    /** The word. */
    text: string
    /** The badge's colour: a theme token by default (`hsl(var(--accent))`). */
    color?: string
    /** The word's colour (`hsl(var(--accent-fg))` by default). */
    ink?: string
    /** The dot's colour, the word's by default. */
    dot?: string
    /** How much of the badge colour covers the picture under the glass, 0 to 1. */
    tint?: number
    /** Words a second the word flows by; 0 holds it still. */
    speed?: number
  }>(),
  {
    color: 'hsl(var(--accent))',
    ink: 'hsl(var(--accent-fg))',
    dot: undefined,
    tint: 0.82,
    speed: 0.4,
  },
)

const stage = useGlassStage()
const element = ref<HTMLSpanElement | null>(null)
let part: BadgePart | null = null
let remove = () => {}

function sync() {
  if (part)
    part.look = {
      text: props.text,
      color: props.color,
      ink: props.ink,
      dot: props.dot ?? props.ink,
      tint: props.tint,
      speed: props.speed,
    }
  stage.repaint = true
  stage.mark()
}

onMounted(() => {
  if (element.value === null) return
  part = new BadgePart(stage, element.value)
  remove = stage.add(part)
  sync()
})

onBeforeUnmount(() => {
  remove()
  part?.dispose()
  part = null
})

watch(() => [props.text, props.color, props.ink, props.dot, props.tint, props.speed], sync)
</script>

<template>
  <span ref="element" class="glass-badge" data-slot="glass-badge" :style="{ background: color, color: ink }">
    <span class="glass-badge__word" aria-hidden="true">{{ text }}</span>
    <span class="glass-badge__text">{{ text }}</span>
  </span>
</template>

<style scoped>
.glass-badge {
  display: grid;
  overflow: hidden;
  width: 64px;
  height: 22px;
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1rem;
  place-items: center;
}

/* On a ready stage the word is painted under the glass. */
[data-glass='ready'] .glass-badge__word {
  visibility: hidden;
}

/* Read by a screen reader, not shown. */
.glass-badge__text {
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
