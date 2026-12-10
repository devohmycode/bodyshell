<script setup lang="ts">
// A text field of liquid glass on a GlassStage. Type and its clear button pinches off its end as a droplet;
// clear it and the droplet melts back. When the browser finds the value invalid (a form's submit), the field
// shakes and the message rises under it, then floats away. Values from the liquid-glass kit (glass-input.tsx,
// DROPLET_GAP and the droplet springs of engine.ts).
import { X } from '@lucide/vue'
import { computed, onBeforeUnmount, onMounted, ref, useAttrs, useId, watch } from 'vue'
import { useGlassStage } from './GlassStage.vue'
import { InputPart } from './shared/glass/parts/input'

const props = withDefaults(
  defineProps<{
    /** The field's name, shown above it. */
    label?: string
    /** The clear button's accessible name. */
    clearLabel: string
    /** The message shown when the browser finds the value invalid (on a form's submit): the field shakes and it rises under the field. */
    invalidMessage?: (validity: ValidityState) => string
    /** The text, when the page holds it (v-model). */
    modelValue?: string
    id?: string
  }>(),
  {
    label: undefined,
    invalidMessage: undefined,
    modelValue: undefined,
    id: undefined,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

defineSlots<{
  /** An icon at the start of the field. */
  icon?: () => unknown
}>()

defineOptions({ inheritAttrs: false })

// What the page sets on the component goes to its input, as on an input of its own; its class and style go to
// the field's box. The value is bound only when the page holds it, so a field that holds its own keeps it.
// (Attributes are not reactive: these are read at each render.)
const attrs = useAttrs()
function inputAttrs() {
  const own = Object.fromEntries(
    Object.entries(attrs).filter(([name]) => name !== 'class' && name !== 'style' && name !== 'aria-describedby'),
  )
  return props.modelValue === undefined ? own : { ...own, value: props.modelValue }
}

const stage = useGlassStage()
const root = ref<HTMLDivElement | null>(null)
const field = ref<HTMLDivElement | null>(null)
const input = ref<HTMLInputElement | null>(null)
const clear = ref<HTMLButtonElement | null>(null)
const pills = ref<HTMLDivElement | null>(null)
const message = ref<HTMLSpanElement | null>(null)
const generated = useId()
const inputId = computed(() => props.id ?? generated)
const messageId = computed(() => `${inputId.value}-message`)
const describedBy = () => [attrs['aria-describedby'], messageId.value].filter(Boolean).join(' ')
let part: InputPart | null = null
let remove = () => {}

onMounted(() => {
  if (!root.value || !field.value || !input.value || !clear.value || !pills.value || !message.value) return
  part = new InputPart(stage, {
    root: root.value,
    field: field.value,
    input: input.value,
    clear: clear.value,
    pills: pills.value,
    message: message.value,
  })
  part.invalidMessage = props.invalidMessage
  remove = stage.add(part)
})

onBeforeUnmount(() => {
  remove()
  part?.dispose()
  part = null
})

watch(
  () => props.invalidMessage,
  (invalidMessage) => {
    if (part) part.invalidMessage = invalidMessage
  },
)

// A value the page sets moves the droplet too.
watch(
  () => props.modelValue,
  () => part?.sync(),
  { flush: 'post' },
)

function typed(event: Event) {
  if (event.target instanceof HTMLInputElement) emit('update:modelValue', event.target.value)
}
</script>

<template>
  <div
    ref="root"
    class="glass-input"
    :class="$attrs.class"
    :style="$attrs.style"
    data-slot="glass-input"
    data-glass-skip=""
  >
    <label v-if="label !== undefined" class="glass-input__label" :for="inputId">{{ label }}</label>
    <div ref="field" class="glass-input__field">
      <slot name="icon" />
      <input
        v-bind="inputAttrs()"
        :id="inputId"
        ref="input"
        class="glass-input__control"
        :aria-describedby="describedBy()"
        @input="typed"
      />
      <span class="glass-input__room" aria-hidden="true" />
      <button
        ref="clear"
        type="button"
        class="glass-input__clear"
        :aria-label="clearLabel"
        aria-hidden="true"
        tabindex="-1"
      >
        <X aria-hidden="true" :stroke-width="2.25" />
      </button>
    </div>
    <div ref="pills" class="glass-input__pills" aria-hidden="true" />
    <span :id="messageId" ref="message" class="glass-input__message" />
  </div>
</template>

<style scoped>
.glass-input {
  position: relative;
  z-index: 2;
  min-width: 0;
}

.glass-input__label {
  position: absolute;
  bottom: calc(100% + 8px);
  left: 16px;
  color: hsl(var(--fg));
  font-size: 0.875rem;
  font-weight: 500;
  line-height: 1;
}

.glass-input__field {
  position: relative;
  display: flex;
  height: 40px;
  align-items: center;
  padding: 0 16px;
  border-radius: 999px;
  color: hsl(var(--fg));
  gap: 8px;
}

.glass-input__field:has(.glass-input__control:focus-visible) {
  outline: 2px solid hsl(var(--accent) / 70%);
  outline-offset: 2px;
}

.glass-input__field > :deep(svg) {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  color: hsl(var(--muted));
}

[data-glass='css'] .glass-input__field {
  background: hsl(var(--bg) / 70%);
  box-shadow: 0 0 0 1px hsl(var(--fg) / 10%);
}

[data-glass='wait'] .glass-input__field {
  background: hsl(var(--bg) / 70%);
}

.glass-input__control {
  min-width: 0;
  height: 100%;
  flex: 1;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 0.875rem;
  font-weight: 500;
  outline: none;
}

.glass-input__control::placeholder {
  color: hsl(var(--muted));
  font-weight: 400;
}

/* The room the clear button takes while there is text. */
.glass-input__room {
  width: 0;
  flex-shrink: 0;
  margin-left: -8px;
  transition: width 300ms cubic-bezier(0.2, 0.8, 0.2, 1);
}

.glass-input__field[data-out] .glass-input__room {
  width: 42px;
}

.glass-input__clear {
  position: absolute;
  top: 0;
  right: 0;
  display: grid;
  width: 40px;
  height: 40px;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: inherit;
  cursor: pointer;
  filter: blur(6px);
  opacity: 0;
  outline: none;
  place-items: center;
  pointer-events: none;
  scale: 0.4;
  transition:
    opacity 150ms cubic-bezier(0.2, 0.8, 0.2, 1),
    scale 150ms cubic-bezier(0.2, 0.8, 0.2, 1),
    filter 150ms cubic-bezier(0.2, 0.8, 0.2, 1);
}

.glass-input__clear:focus-visible {
  outline: 2px solid hsl(var(--accent) / 70%);
  outline-offset: 2px;
}

.glass-input__clear svg {
  width: 16px;
  height: 16px;
}

.glass-input__field[data-out] .glass-input__clear {
  filter: none;
  opacity: 0.7;
  pointer-events: auto;
  scale: 1;
  transition-delay: 150ms;
  transition-duration: 300ms;
}

/* The messages: each pill rises under the field, then floats away (the part makes them). */
.glass-input__pills {
  position: absolute;
  z-index: 1;
  top: calc(100% + 12px);
  right: 0;
  left: 0;
  display: grid;
  height: 0;
  justify-items: center;
}

.glass-input__pills :deep(.glass-input__pill) {
  padding: 6px 14px;
  border-radius: 999px;
  backdrop-filter: blur(3px);
  background: hsl(var(--danger) / 12%);
  color: hsl(var(--danger));
  font-size: 0.875rem;
  grid-column: 1;
  grid-row: 1;
  letter-spacing: 0.02em;
  line-height: 1.25rem;
  white-space: nowrap;
}

/* Read by a screen reader, not shown. */
.glass-input__message {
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

@media (prefers-reduced-motion: reduce) {
  .glass-input__room,
  .glass-input__clear {
    transition: none;
  }
}
</style>
