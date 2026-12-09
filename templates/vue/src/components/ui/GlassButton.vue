<script setup lang="ts">
// A button of liquid glass on a GlassStage: it swells under the pointer, grows when pressed, follows a held
// pointer a little and swings back. It flashes where it was pressed and keeps a soft light there while
// held. Two glass buttons pulled together melt into one body, and a little of their light crosses over.
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useGlassStage } from './GlassStage.vue'
import { ButtonPart } from './shared/glass/parts/button'

const props = withDefaults(
  defineProps<{
    /** Whether the glass follows a held pointer a little and swings back when let go (on by default). */
    pull?: boolean
    /** How much of the stage's tint covers the glass, 0 to 1 (the stage's lens setting by default; 0.6 reads well over any backdrop). */
    cover?: number
    type?: 'button' | 'submit' | 'reset'
  }>(),
  {
    pull: true,
    cover: undefined,
    type: 'button',
  },
)

defineSlots<{
  /** The label: a GlassSwap changes it letter by letter. */
  default?: () => unknown
}>()

const stage = useGlassStage()
const element = ref<HTMLButtonElement | null>(null)
let part: ButtonPart | null = null
let remove = () => {}

onMounted(() => {
  if (element.value === null) return
  part = new ButtonPart(stage, element.value)
  part.pull = props.pull
  part.cover = props.cover
  remove = stage.add(part)
})

onBeforeUnmount(() => {
  remove()
  part?.dispose()
  part = null
})

watch(
  () => props.pull,
  (pull) => {
    if (part) part.pull = pull
  },
)

watch(
  () => props.cover,
  (cover) => {
    if (part) part.cover = cover
    stage.mark()
  },
)
</script>

<template>
  <button ref="element" class="glass-button" :type="type" data-slot="glass-button" data-glass-skip="">
    <slot />
  </button>
</template>

<style scoped>
.glass-button {
  position: relative;
  z-index: 2;
  display: inline-flex;
  min-width: 56px;
  height: 56px;
  align-items: center;
  justify-content: center;
  padding: 0 28px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: hsl(var(--fg));
  cursor: grab;
  font-size: 1.125rem;
  font-weight: 600;
  gap: 8px;
  line-height: 1;
  outline: none;
  text-shadow: 0 1px 0 hsl(var(--bg) / 45%);
  touch-action: none;
  transform-origin: center;
  user-select: none;
  white-space: nowrap;
  will-change: transform;
}

.glass-button:active {
  cursor: grabbing;
}

.glass-button:focus-visible {
  outline: 2px solid hsl(var(--accent) / 70%);
  outline-offset: 6px;
}

.glass-button:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.glass-button :deep(svg) {
  width: 24px;
  height: 24px;
  flex-shrink: 0;
}

/* Before the first picture, and without WebGL2: a pane of CSS glass. */
[data-glass='wait'] .glass-button {
  background: hsl(var(--bg) / 55%);
}

[data-glass='css'] .glass-button {
  border: 1px solid hsl(var(--bg) / 70%);
  backdrop-filter: blur(6px) saturate(1.5);
  background: hsl(var(--bg) / 30%);
  box-shadow:
    0 10px 15px -3px hsl(0 0% 0% / 10%),
    0 4px 6px -4px hsl(0 0% 0% / 10%);
}
</style>
