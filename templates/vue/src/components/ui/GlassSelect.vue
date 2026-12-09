<script setup lang="ts">
// A select of liquid glass on a GlassStage: its list swells out of its button as one body of glass, held by a
// neck that stretches and snaps; closing plays the same motion backwards. From the keys it opens and closes
// at once: arrows, Home, End, a letter, Enter or Space to choose, Escape to close. Values from the
// liquid-glass kit (glass-select.tsx and glass-popup.tsx).
import { ChevronDown } from '@lucide/vue'
import { computed, onBeforeUnmount, onMounted, ref, useId } from 'vue'
import { useGlassStage } from './GlassStage.vue'
import { SelectPart } from './shared/glass/parts/select'

/** One choice of a GlassSelect. */
export interface GlassSelectOption {
  readonly value: string
  readonly label: string
  readonly disabled?: boolean
}

const props = withDefaults(
  defineProps<{
    /** The select's name, shown above it. */
    label: string
    /** What the button says while nothing is chosen. */
    placeholder?: string
    options: readonly GlassSelectOption[]
    /** The value chosen, when the page holds it (v-model). */
    modelValue?: string
    /** The value chosen at first, when the select holds it. */
    defaultValue?: string
  }>(),
  {
    placeholder: undefined,
    modelValue: undefined,
    defaultValue: undefined,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const stage = useGlassStage()
const root = ref<HTMLDivElement | null>(null)
const trigger = ref<HTMLButtonElement | null>(null)
const wrap = ref<HTMLSpanElement | null>(null)
const shadow = ref<HTMLSpanElement | null>(null)
const panel = ref<HTMLDivElement | null>(null)
const list = ref<HTMLDivElement | null>(null)
const own = ref(props.defaultValue)
const chosen = computed(() => props.modelValue ?? own.value)
const selected = computed(() => props.options.find((option) => option.value === chosen.value))
const id = useId()
let part: SelectPart | null = null
let remove = () => {}

onMounted(() => {
  if (!root.value || !trigger.value || !wrap.value || !panel.value || !list.value) return
  part = new SelectPart(stage, {
    root: root.value,
    trigger: trigger.value,
    wrap: wrap.value,
    panel: panel.value,
    list: list.value,
    shadow: shadow.value,
  })
  part.onChoose = (next) => {
    if (props.modelValue === undefined) own.value = next
    emit('update:modelValue', next)
  }
  remove = stage.add(part)
})

onBeforeUnmount(() => {
  remove()
  part?.dispose()
  part = null
})
</script>

<template>
  <div ref="root" class="glass-select" data-slot="glass-select" data-glass-skip="">
    <span :id="`${id}-label`" class="glass-select__label">{{ label }}</span>
    <span ref="wrap" class="glass-select__wrap">
      <button
        ref="trigger"
        type="button"
        class="glass-select__trigger"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded="false"
        :aria-controls="`${id}-list`"
        :aria-labelledby="`${id}-label ${id}-value`"
      >
        <span :id="`${id}-value`" :class="{ 'glass-select__placeholder': !selected }">
          {{ selected ? selected.label : placeholder }}
        </span>
        <ChevronDown class="glass-select__chevron" aria-hidden="true" />
      </button>
    </span>
    <span ref="shadow" class="glass-select__shadow" aria-hidden="true" />
    <div :id="`${id}-list`" ref="panel" class="glass-select__panel" hidden>
      <div ref="list" class="glass-select__list" role="listbox" :aria-labelledby="`${id}-label`">
        <div
          v-for="(option, index) in options"
          :key="option.value"
          class="glass-select__option"
          role="option"
          tabindex="-1"
          :data-value="option.value"
          :aria-selected="option.value === chosen"
          :aria-disabled="option.disabled ? true : undefined"
          :style="{ '--i': index }"
        >
          {{ option.label }}
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.glass-select {
  position: relative;
  z-index: 2;
  display: flex;
  width: min(256px, 100% - 32px);
  flex-direction: column;
  align-items: stretch;
  gap: 8px;
}

.glass-select__label {
  padding: 0 4px;
  color: hsl(var(--fg));
  font-size: 0.875rem;
  font-weight: 500;
  line-height: 1.25;
}

.glass-select__wrap {
  display: block;
}

.glass-select__trigger {
  display: flex;
  width: 100%;
  height: 48px;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px 0 20px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: hsl(var(--fg));
  cursor: pointer;
  font-size: 15px;
  font-weight: 500;
  gap: 8px;
  line-height: 1;
  outline: none;
  touch-action: none;
  transform-origin: center;
  white-space: nowrap;
}

.glass-select__trigger:focus-visible {
  outline: 2px solid hsl(var(--accent) / 70%);
  outline-offset: 2px;
}

[data-glass='css'] .glass-select__trigger {
  background: hsl(var(--bg) / 60%);
  box-shadow: 0 0 0 1px hsl(var(--fg) / 10%);
}

[data-glass='wait'] .glass-select__trigger {
  background: hsl(var(--bg) / 60%);
}

.glass-select__placeholder,
.glass-select__chevron {
  color: hsl(var(--muted));
}

.glass-select__chevron {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}

/* A box that follows the list's glass and casts its shadow. */
.glass-select__shadow {
  position: absolute;
  top: 0;
  left: 0;
  box-shadow:
    0 20px 48px hsl(0 0% 0% / 10.5%),
    0 3px 10px hsl(0 0% 0% / 4.5%);
  opacity: 0;
  pointer-events: none;
}

.glass-select__panel {
  position: absolute;
  z-index: 2;
  top: calc(100% + 12px);
  right: 0;
  left: 0;
  color: hsl(var(--fg));
  font-size: 15px;
  font-weight: 500;
  line-height: 1.25;
}

.glass-select__panel[hidden] {
  display: none;
}

[data-glass='css'] .glass-select__panel {
  border: 1px solid hsl(var(--line));
  border-radius: 24px;
  backdrop-filter: blur(16px);
  background: hsl(var(--bg) / 85%);
}

.glass-select__list {
  display: flex;
  flex-direction: column;
  padding: 6px;
}

/* The items come in one after the other once the list is nearly out. */
.glass-select__option {
  display: flex;
  height: 40px;
  align-items: center;
  padding: 0 14px;
  border-radius: 16px;
  cursor: pointer;
  opacity: 0;
  outline: none;
  transition:
    opacity 70ms cubic-bezier(0.4, 0, 0.2, 1),
    translate 70ms cubic-bezier(0.4, 0, 0.2, 1);
  translate: 0 6px;
  white-space: nowrap;
}

.glass-select__option:focus-visible {
  outline: 2px solid hsl(var(--accent) / 70%);
  outline-offset: 2px;
}

.glass-select__option[aria-disabled='true'] {
  cursor: default;
}

.glass-select__option[aria-selected='true'] {
  font-weight: 600;
}

.glass-select__option[data-highlighted] {
  background: hsl(var(--fg) / 8%);
}

.glass-select__panel[data-items-in] .glass-select__option {
  opacity: 1;
  transition-delay: calc(var(--i) * 60ms);
  transition-duration: 220ms;
  transition-timing-function: ease-out;
  translate: 0 0;
}

.glass-select__panel[data-items-in] .glass-select__option[aria-disabled='true'],
[data-glass='css'] .glass-select__option[aria-disabled='true'] {
  opacity: 0.4;
}

[data-glass='css'] .glass-select__option {
  opacity: 1;
  translate: 0 0;
}

@media (prefers-reduced-motion: reduce) {
  .glass-select__option {
    transition: none;
  }
}
</style>
