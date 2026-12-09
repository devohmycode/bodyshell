<script setup lang="ts">
// A card of frosted liquid glass that content sits on: it blurs, saturates and tints what lies behind it,
// and its rim pulls the picture towards the centre. It has no light of its own but where it is pressed.
// Values from the liquid-glass kit (glass-card.tsx).
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useGlassStage } from './GlassStage.vue'
import { CardPart } from './shared/glass/parts/card'

const props = withDefaults(
  defineProps<{
    /** The corner radius in pixels, for the card and its glass. */
    radius?: number
  }>(),
  {
    radius: 28,
  },
)

defineSlots<{
  /** What sits on the card. */
  default?: () => unknown
}>()

const stage = useGlassStage()
const element = ref<HTMLDivElement | null>(null)
let part: CardPart | null = null
let remove = () => {}

onMounted(() => {
  if (element.value === null) return
  part = new CardPart(stage, element.value)
  part.radius = props.radius
  remove = stage.add(part)
})

onBeforeUnmount(() => {
  remove()
  part?.dispose()
  part = null
})

watch(
  () => props.radius,
  (radius) => {
    if (part) part.radius = radius
    stage.mark()
  },
)
</script>

<template>
  <div
    ref="element"
    class="glass-card"
    data-slot="glass-card"
    data-glass-skip=""
    :style="{ borderRadius: `${radius}px` }"
  >
    <slot />
  </div>
</template>

<style scoped>
.glass-card {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  box-shadow:
    0 16.5px 36px hsl(0 0% 0% / 8%),
    0 26.4px 55.9px hsl(0 0% 0% / 8%);
  color: hsl(var(--fg));
  user-select: none;
}

/* Before the first picture, and without WebGL2: a pane of CSS glass. */
[data-glass='css'] .glass-card,
[data-glass='wait'] .glass-card {
  backdrop-filter: blur(3px) saturate(1.5);
  background: hsl(var(--bg) / 85%);
}
</style>
