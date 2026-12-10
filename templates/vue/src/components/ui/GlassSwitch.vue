<script setup lang="ts">
// A switch whose knob is liquid glass: a pill at rest that swells into a clear lens while it crosses the
// track, then frosts back over where it lands. Tap it, drag it or flick it; Space and Enter toggle it.
// Sizes and optics are the liquid-glass kit's (controls/glass: physics.ts, Switch.tsx).
import { computed, onBeforeUnmount, onMounted, ref, useAttrs, useId, watch } from 'vue'
import { useGlassStage } from './GlassStage.vue'
import { SwitchPart } from './shared/glass/parts/switch'

const props = withDefaults(
  defineProps<{
    /** Whether it is on, when the page holds it (v-model). */
    modelValue?: boolean
    /** Whether it is on at first, when the switch holds it. */
    defaultChecked?: boolean
    /** The track's colour when on: a theme token by default (`hsl(var(--accent))`). */
    color?: string
    /** The setting's name, shown beside the switch. */
    label?: string
    /** A line under the label. */
    description?: string
    id?: string
    disabled?: boolean
  }>(),
  {
    modelValue: undefined,
    defaultChecked: false,
    color: 'hsl(var(--accent))',
    label: undefined,
    description: undefined,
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
let part: SwitchPart | null = null
let remove = () => {}

function sync() {
  if (!part) return
  part.on = on.value
  part.color = props.color
  stage.repaint = true
  stage.mark()
}

onMounted(() => {
  if (element.value === null) return
  part = new SwitchPart(stage, element.value, on.value)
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

watch([on, () => props.color], sync)
</script>

<template>
  <div class="glass-switch" :class="$attrs.class" :style="$attrs.style" data-glass-skip="">
    <button
      v-bind="buttonAttrs()"
      :id="controlId"
      ref="element"
      type="button"
      class="glass-switch__control"
      role="switch"
      :aria-checked="on"
      :disabled="disabled"
      data-slot="glass-switch"
      :style="{ '--glass-color': color }"
    />
    <label v-if="label !== undefined" class="glass-switch__label" :for="controlId">
      {{ label }}
      <small v-if="description !== undefined" class="glass-switch__description">{{ description }}</small>
    </label>
  </div>
</template>

<style scoped>
.glass-switch {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 12px;
}

.glass-switch__control {
  width: 82px;
  height: 36px;
  flex-shrink: 0;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: transparent;
  cursor: pointer;
  outline: none;
  touch-action: none;
}

.glass-switch__control:focus-visible {
  outline: 2px solid hsl(var(--accent) / 70%);
  outline-offset: 2px;
}

.glass-switch__control:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.glass-switch__label {
  color: hsl(var(--fg));
  cursor: pointer;
  font-size: 0.875rem;
  font-weight: 500;
  line-height: 1.25;
}

.glass-switch__description {
  display: block;
  color: hsl(var(--muted));
  font-size: 0.75rem;
  font-weight: 400;
}

/* Before the first picture, and without WebGL2: a plain track. */
[data-glass='css'] .glass-switch__control,
[data-glass='wait'] .glass-switch__control {
  background: hsl(var(--muted) / 40%);
}

[data-glass='css'] .glass-switch__control[aria-checked='true'],
[data-glass='wait'] .glass-switch__control[aria-checked='true'] {
  background: var(--glass-color);
}
</style>
