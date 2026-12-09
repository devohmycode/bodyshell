<script setup lang="ts">
// An accordion of liquid glass on a GlassStage: glass pills that each grow into a card, width and height
// together over 0.45 s, while the others make room. The label leaves at once, the content rises in 150 ms
// later, and the card takes the soft light of a choice as it opens. While one is open, glass buttons step to
// the card before or after it and close it (Escape closes it too). Up to five items; the close button sits
// at the stage's top right, so put the accordion straight in its GlassStage. The content of each item goes in
// the slot named after its value. Values from the liquid-glass kit (glass-accordion.tsx).
import { ChevronDown, ChevronUp, X } from '@lucide/vue'
import { type Component, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { useGlassStage } from './GlassStage.vue'
import { AccordionPart } from './shared/glass/parts/accordion'

/** One item of a GlassAccordion: the pill's label and icon; the card it grows into is the slot named after its value. */
export interface GlassAccordionItem {
  readonly value: string
  readonly label: string
  readonly icon?: Component
}

const props = withDefaults(
  defineProps<{
    items: readonly GlassAccordionItem[]
    /** The list's accessible name. */
    label: string
    /** The buttons' accessible names. */
    labels: { readonly previous: string; readonly next: string; readonly close: string }
    /** The open item, or null; when the page holds it (v-model). */
    modelValue?: string | null
    /** The item open at first. */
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
let part: AccordionPart | null = null
let remove = () => {}

/** Whether an item is open as the page renders it; the part opens and closes them after. */
const opened = (item: GlassAccordionItem) => item.value === (props.modelValue ?? props.defaultValue)

onMounted(() => {
  if (root.value === null) return
  part = new AccordionPart(stage, root.value)
  part.onChange = (index) => emit('update:modelValue', props.items[index]?.value ?? null)
  remove = stage.add(part)
})

onBeforeUnmount(() => {
  remove()
  part?.dispose()
  part = null
})

// The items are read once; the open one follows `modelValue`.
watch([() => props.modelValue, () => props.items], ([value, items]) => {
  if (value === undefined) return
  const index = items.findIndex((item) => item.value === value)
  if (part && part.current() !== index) part.select(index)
})
</script>

<template>
  <div ref="root" class="glass-accordion" data-slot="glass-accordion" data-glass-skip="">
    <div class="glass-accordion__steps">
      <span class="glass-accordion__wrap glass-accordion__wrap--step">
        <button type="button" class="glass-accordion__button" data-glass-act="prev" :aria-label="labels.previous">
          <ChevronUp aria-hidden="true" :stroke-width="2.5" />
        </button>
      </span>
      <span class="glass-accordion__wrap glass-accordion__wrap--step">
        <button type="button" class="glass-accordion__button" data-glass-act="next" :aria-label="labels.next">
          <ChevronDown aria-hidden="true" :stroke-width="2.5" />
        </button>
      </span>
    </div>
    <ul class="glass-accordion__list" :aria-label="label">
      <li
        v-for="(item, index) in items"
        :key="item.value"
        class="glass-accordion__item"
        data-glass-item=""
        :data-open="opened(item) ? '' : undefined"
      >
        <div class="glass-accordion__pill" data-glass-pill="">
          <button
            type="button"
            class="glass-accordion__label"
            data-glass-label=""
            :aria-expanded="opened(item)"
            :aria-controls="`${id}-${index}`"
          >
            <component :is="item.icon" v-if="item.icon" aria-hidden="true" />
            {{ item.label }}
          </button>
          <div :id="`${id}-${index}`" class="glass-accordion__card" role="region" tabindex="-1">
            <slot :name="item.value" />
          </div>
        </div>
      </li>
    </ul>
    <span class="glass-accordion__wrap glass-accordion__wrap--close">
      <button type="button" class="glass-accordion__button" data-glass-act="close" :aria-label="labels.close">
        <X aria-hidden="true" :stroke-width="2.5" />
      </button>
    </span>
  </div>
</template>

<style scoped>
.glass-accordion {
  display: flex;
  max-width: 100%;
  align-items: center;
  gap: 24px;
}

.glass-accordion__steps {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

/* The buttons show while an item is open. */
.glass-accordion__wrap {
  display: inline-block;
  opacity: 0;
  pointer-events: none;
  scale: 0.9;
  transition:
    opacity 150ms ease-out,
    scale 150ms ease-out;
}

.glass-accordion[data-on] .glass-accordion__wrap {
  opacity: 1;
  pointer-events: auto;
  scale: 1;
  transition:
    opacity 0.25s,
    scale 0.15s;
}

.glass-accordion__wrap--step {
  position: relative;
  z-index: 2;
}

.glass-accordion__wrap--close {
  position: absolute;
  z-index: 3;
  top: 16px;
  right: 16px;
}

.glass-accordion__button {
  display: grid;
  width: 36px;
  height: 36px;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: hsl(var(--fg));
  cursor: pointer;
  outline: none;
  place-items: center;
  transform-origin: center;
}

.glass-accordion__button:focus-visible {
  outline: 2px solid hsl(var(--accent) / 70%);
  outline-offset: 2px;
}

.glass-accordion__button[aria-disabled='true'] {
  cursor: default;
  opacity: 0.35;
}

.glass-accordion__button svg {
  width: 20px;
  height: 20px;
}

[data-glass='css'] .glass-accordion__button,
[data-glass='wait'] .glass-accordion__button {
  background: hsl(var(--bg) / 60%);
}

.glass-accordion__list {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding: 0;
  margin: 0;
  gap: 12px;
  list-style: none;
}

.glass-accordion__pill {
  position: relative;
  z-index: 2;
  overflow: hidden;
  border-radius: 28px;
  box-shadow: 0 1px 2px hsl(0 0% 0% / 5%);
  color: hsl(var(--fg));
}

[data-glass='css'] .glass-accordion__pill,
[data-glass='wait'] .glass-accordion__pill {
  background: hsl(var(--bg) / 60%);
}

/* The label leaves at once; it comes back once the card has folded. */
.glass-accordion__label {
  display: flex;
  height: 56px;
  align-items: center;
  padding: 0 32px 0 14px;
  border: 0;
  background: transparent;
  color: inherit;
  cursor: pointer;
  font: inherit;
  font-size: 1rem;
  font-weight: 500;
  gap: 12px;
  outline: none;
  transform-origin: left;
  transition:
    opacity 0.3s cubic-bezier(0, 0, 0.2, 1) 0.2s,
    scale 0.3s cubic-bezier(0, 0, 0.2, 1) 0.2s;
  white-space: nowrap;
}

.glass-accordion__label:focus-visible {
  outline: 2px solid hsl(var(--accent) / 70%);
  outline-offset: 2px;
}

.glass-accordion__label svg {
  width: 28px;
  height: 28px;
  flex-shrink: 0;
}

.glass-accordion__item[data-open] .glass-accordion__label {
  position: absolute;
  opacity: 0;
  pointer-events: none;
  scale: 0.9;
  transition:
    opacity 0.15s,
    scale 0.15s;
}

/* The content rises in 150 ms after the card starts to grow. */
.glass-accordion__card {
  position: absolute;
  top: 0;
  left: 0;
  box-sizing: border-box;
  padding: 28px;
  font-size: 1rem;
  line-height: 1.5;
  opacity: 0;
  outline: none;
  transition:
    opacity 0.15s ease-out,
    translate 0.15s ease-out,
    visibility 0s 0.45s;
  translate: 0 16px;
  visibility: hidden;
}

.glass-accordion__item[data-open] .glass-accordion__card {
  position: relative;
  opacity: 1;
  transition:
    opacity 0.4s ease-out 0.15s,
    translate 0.4s ease-out 0.15s;
  translate: 0 0;
  visibility: visible;
}

@media (prefers-reduced-motion: reduce) {
  .glass-accordion__wrap,
  .glass-accordion[data-on] .glass-accordion__wrap,
  .glass-accordion__label,
  .glass-accordion__item[data-open] .glass-accordion__label,
  .glass-accordion__card,
  .glass-accordion__item[data-open] .glass-accordion__card {
    transition: none;
  }
}
</style>
