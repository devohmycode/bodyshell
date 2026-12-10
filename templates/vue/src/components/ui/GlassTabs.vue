<script setup lang="ts">
// A segmented control whose selection travels as a glass lens: at rest the lens is a flat highlight under
// the chosen option, it clears while it travels or is held and frosts back over where it lands. Drag it
// across, click an option or use the arrow keys. Values from the liquid-glass kit (glass-tabs, glass-lens).
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useGlassStage } from './GlassStage.vue'
import { type GlassTabsOption, TabsPart } from './shared/glass/parts/tabs'

const props = withDefaults(
  defineProps<{
    options: readonly GlassTabsOption[]
    /** The chosen option's value, when the page holds it (v-model). */
    modelValue?: string
    /** The option chosen at first, when the control holds it. */
    defaultValue?: string
    /** What the control is called for a screen reader. */
    label: string
  }>(),
  {
    modelValue: undefined,
    defaultValue: undefined,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const stage = useGlassStage()
const group = ref<HTMLDivElement | null>(null)
const own = ref(props.defaultValue ?? props.options[0]?.value ?? '')
const chosen = computed(() => props.modelValue ?? own.value)
const index = computed(() =>
  Math.max(
    0,
    props.options.findIndex((option) => option.value === chosen.value),
  ),
)
let part: TabsPart | null = null
let remove = () => {}

onMounted(() => {
  if (group.value === null) return
  part = new TabsPart(stage, group.value)
  part.sel = index.value
  part.onPick = (i) => {
    const picked = props.options[i]?.value
    if (picked === undefined) return
    if (props.modelValue === undefined) own.value = picked
    emit('update:modelValue', picked)
  }
  remove = stage.add(part)
})

onBeforeUnmount(() => {
  remove()
  part?.dispose()
  part = null
})

watch(index, (i) => {
  part?.select(i, false, true)
})

watch(
  () => props.options,
  () => {
    part?.bindOptions()
  },
  { flush: 'post' },
)
</script>

<template>
  <div ref="group" class="glass-tabs" role="radiogroup" :aria-label="label" data-slot="glass-tabs" data-glass-skip="">
    <button
      v-for="(option, i) in options"
      :key="option.value"
      type="button"
      class="glass-tabs__option"
      :class="{ 'glass-tabs__option--chosen': i === index }"
      role="radio"
      :aria-checked="i === index"
      :tabindex="i === index ? 0 : -1"
    >
      {{ option.label }}
    </button>
  </div>
</template>

<style scoped>
.glass-tabs {
  position: relative;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  padding: 4px;
  border-radius: 999px;
  gap: 4px;
  touch-action: pan-y;
}

.glass-tabs__option {
  height: 40px;
  padding: 0 16px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: hsl(var(--muted));
  cursor: pointer;
  font-size: 0.875rem;
  font-weight: 600;
  line-height: 1;
  outline: none;
  user-select: none;
}

.glass-tabs__option:focus-visible {
  outline: 2px solid hsl(var(--accent) / 70%);
  outline-offset: 2px;
}

/* On a ready stage the labels are painted under the lens; the one it rests on takes its colour from the glass. */
[data-glass='ready'] .glass-tabs__option {
  color: transparent;
}

[data-glass='css'] .glass-tabs,
[data-glass='wait'] .glass-tabs {
  background: hsl(var(--fg) / 5%);
}

[data-glass='css'] .glass-tabs__option--chosen,
[data-glass='wait'] .glass-tabs__option--chosen {
  background: hsl(var(--bg));
  color: hsl(var(--fg));
}
</style>
