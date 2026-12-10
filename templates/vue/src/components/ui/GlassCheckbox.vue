<script setup lang="ts">
// A checkbox under a cap of clear glass: the cap swells while pressed and lights where it was pressed,
// and the check draws itself in from its short arm to its tip. Space toggles it, square or round.
// Sizes and optics are the liquid-glass kit's (controls/glass: physics.ts, Checkbox.tsx).
import { computed, onBeforeUnmount, onMounted, ref, useAttrs, useId, watch } from 'vue'
import { useGlassStage } from './GlassStage.vue'
import { CheckboxPart } from './shared/glass/parts/checkbox'

const props = withDefaults(
  defineProps<{
    /** Whether it is checked, when the page holds it (v-model). */
    modelValue?: boolean
    /** Whether it is checked at first, when the checkbox holds it. */
    defaultChecked?: boolean
    /** The box's colour when checked: a theme token by default (`hsl(var(--accent))`). */
    color?: string
    shape?: 'square' | 'circle'
    /** What it is for, shown beside it. */
    label?: string
    id?: string
    disabled?: boolean
  }>(),
  {
    modelValue: undefined,
    defaultChecked: false,
    color: 'hsl(var(--accent))',
    shape: 'square',
    label: undefined,
    id: undefined,
    disabled: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

defineOptions({ inheritAttrs: false })

// What the page sets on the component goes to its button, as on a button of its own; its class and style
// go to the row around it.
const attrs = useAttrs()
const buttonAttrs = () =>
  Object.fromEntries(Object.entries(attrs).filter(([name]) => name !== 'class' && name !== 'style'))

const stage = useGlassStage()
const element = ref<HTMLButtonElement | null>(null)
const own = ref(props.defaultChecked)
const on = computed(() => props.modelValue ?? own.value)
const generated = useId()
const controlId = computed(() => props.id ?? generated)
let part: CheckboxPart | null = null
let remove = () => {}

function sync() {
  if (!part) return
  part.on = on.value
  part.circle = props.shape === 'circle'
  part.color = props.color
  stage.repaint = true
  stage.mark()
}

onMounted(() => {
  if (element.value === null) return
  part = new CheckboxPart(stage, element.value, on.value)
  part.onToggle = (next) => {
    if (props.modelValue === undefined) own.value = next
    emit('update:modelValue', next)
  }
  remove = stage.add(part)
  sync()
})

onBeforeUnmount(() => {
  remove()
  part?.dispose()
  part = null
})

watch([on, () => props.shape, () => props.color], sync)
</script>

<template>
  <div class="glass-checkbox" :class="$attrs.class" :style="$attrs.style" data-glass-skip="">
    <button
      v-bind="buttonAttrs()"
      :id="controlId"
      ref="element"
      type="button"
      class="glass-checkbox__box"
      :class="`glass-checkbox__box--${shape}`"
      role="checkbox"
      :aria-checked="on"
      :disabled="disabled"
      data-slot="glass-checkbox"
      :style="{ '--glass-color': color }"
    />
    <label v-if="label !== undefined" class="glass-checkbox__label" :for="controlId">{{ label }}</label>
  </div>
</template>

<style scoped>
.glass-checkbox {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 12px;
}

.glass-checkbox__box {
  width: 28px;
  height: 28px;
  flex-shrink: 0;
  padding: 0;
  border: 0;
  border-radius: 8px;
  background: transparent;
  cursor: pointer;
  outline: none;
}

.glass-checkbox__box--circle {
  border-radius: 999px;
}

.glass-checkbox__box:focus-visible {
  outline: 2px solid hsl(var(--accent) / 70%);
  outline-offset: 2px;
}

.glass-checkbox__box:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.glass-checkbox__label {
  color: hsl(var(--fg));
  cursor: pointer;
  font-size: 0.875rem;
  font-weight: 500;
  line-height: 1.25;
}

/* Before the first picture, and without WebGL2: a plain box. */
[data-glass='css'] .glass-checkbox__box,
[data-glass='wait'] .glass-checkbox__box {
  background: hsl(var(--fg) / 5%);
}

[data-glass='css'] .glass-checkbox__box[aria-checked='true'],
[data-glass='wait'] .glass-checkbox__box[aria-checked='true'] {
  background: var(--glass-color);
}
</style>
