<script setup lang="ts">
// An accordion of liquid glass tiles on a GlassStage: a block of tiles that part. One spring per tile
// (stiffness 300, damping 20) drives its panel's height, its margins and its corners: an open tile stands
// 10 px clear of its neighbours, rounded all round, and the neighbours round the corners facing it. Up to
// eight tiles. The answer of each tile goes in the slot named after its value. Values from the liquid-glass
// kit (glass-accordion.tsx, its tiles).
import { ChevronDown } from '@lucide/vue'
import { onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { useGlassStage } from './GlassStage.vue'
import { TilesPart } from './shared/glass/parts/accordion-tiles'

/** One tile of a GlassAccordionTiles: its question; its answer is the slot named after its value. */
export interface GlassAccordionTile {
  readonly value: string
  readonly title: string
}

const props = withDefaults(
  defineProps<{
    items: readonly GlassAccordionTile[]
    /** The open tile, or null; when the page holds it (v-model). */
    modelValue?: string | null
    /** The tile open at first. */
    defaultValue?: string
  }>(),
  {
    modelValue: undefined,
    defaultValue: undefined,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string | null]
}>()

const stage = useGlassStage()
const root = ref<HTMLDivElement | null>(null)
const id = useId()
let part: TilesPart | null = null
let remove = () => {}

/** Whether a tile is open as the page renders it; the part opens and closes them after. */
const opened = (item: GlassAccordionTile) => item.value === (props.modelValue ?? props.defaultValue)

onMounted(() => {
  if (root.value === null) return
  part = new TilesPart(stage, root.value)
  part.onChange = (index) => emit('update:modelValue', props.items[index]?.value ?? null)
  remove = stage.add(part)
})

onBeforeUnmount(() => {
  remove()
  part?.dispose()
  part = null
})

// The tiles are read once; the open one follows `modelValue`.
watch([() => props.modelValue, () => props.items], ([value, items]) => {
  if (value === undefined) return
  const index = items.findIndex((item) => item.value === value)
  if (part && part.current() !== index) part.select(index)
})
</script>

<template>
  <div ref="root" class="glass-tiles" data-slot="glass-accordion-tiles" data-glass-skip="">
    <div
      v-for="(item, index) in items"
      :key="item.value"
      class="glass-tiles__tile"
      data-glass-tile=""
      :data-open="opened(item) ? '' : undefined"
    >
      <h3 class="glass-tiles__heading">
        <button
          :id="`${id}-q${index}`"
          type="button"
          class="glass-tiles__question"
          :aria-expanded="opened(item)"
          :aria-controls="`${id}-p${index}`"
        >
          {{ item.title }}
          <ChevronDown aria-hidden="true" />
        </button>
      </h3>
      <div
        :id="`${id}-p${index}`"
        class="glass-tiles__panel"
        role="region"
        :aria-labelledby="`${id}-q${index}`"
        :inert="!opened(item)"
      >
        <div class="glass-tiles__answer">
          <slot :name="item.value" />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.glass-tiles {
  position: relative;
  z-index: 2;
  display: flex;
  width: min(448px, 100% - 32px);
  flex-direction: column;
}

.glass-tiles__tile {
  position: relative;
  padding: 0 24px;
  border: 1px solid transparent;
  color: hsl(var(--fg));
}

[data-glass='css'] .glass-tiles__tile,
[data-glass='wait'] .glass-tiles__tile {
  background: hsl(var(--bg) / 60%);
}

/* A line between two tiles that touch. */
.glass-tiles__tile[data-seam]::before {
  position: absolute;
  top: 0;
  right: 18px;
  left: 18px;
  height: 1px;
  background: hsl(var(--fg) / 10%);
  content: '';
}

.glass-tiles__heading {
  margin: 0;
}

.glass-tiles__question {
  display: flex;
  width: 100%;
  justify-content: space-between;
  padding: 10px 0;
  border: 0;
  background: transparent;
  color: inherit;
  cursor: pointer;
  font: inherit;
  font-size: 1rem;
  font-weight: 600;
  gap: 16px;
  line-height: 1.35;
  outline: none;
  text-align: left;
}

.glass-tiles__question:hover {
  text-decoration: underline;
}

.glass-tiles__question:focus-visible {
  outline: 2px solid hsl(var(--accent) / 70%);
  outline-offset: 2px;
}

.glass-tiles__question svg {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  margin-top: 4px;
  color: hsl(var(--muted));
  transition: rotate 200ms cubic-bezier(0.4, 0, 0.2, 1);
}

.glass-tiles__tile[data-open] .glass-tiles__question svg {
  rotate: 180deg;
}

.glass-tiles__panel {
  overflow: hidden;
  height: 0;
}

.glass-tiles__answer {
  padding-bottom: 10px;
  color: hsl(var(--muted));
  font-size: 1rem;
  line-height: 26px;
}

@media (prefers-reduced-motion: reduce) {
  .glass-tiles__question svg {
    transition: none;
  }
}
</style>
