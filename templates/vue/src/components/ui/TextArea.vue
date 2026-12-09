<script setup lang="ts">
// A labelled field for several lines of text, with a hint or an error message under it and, with a
// limit, a count of the characters typed out of it. It grows with its text from `rows` lines up to
// `maxRows`, then scrolls.
// After the catalogue of SIGMA-UI (MIT).
import { nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import './shared/field.css'

const props = withDefaults(
  defineProps<{
    label: string
    placeholder?: string
    hint?: string
    error?: string
    /** The lines shown when empty. */
    rows?: number
    /** The lines it grows to before it scrolls. */
    maxRows?: number
    /** Shows a count of the characters typed, out of this many. */
    maxlength?: number
    disabled?: boolean
  }>(),
  {
    rows: 4,
    maxRows: 10,
  },
)

const model = defineModel<string>({ required: true })
const id = useId()
const input = ref<HTMLTextAreaElement | null>(null)

// The height follows the text: measured from scratch each time, between `rows` and `maxRows` lines.
function fit() {
  const element = input.value
  if (!element) return
  const style = getComputedStyle(element)
  const line = Number.parseFloat(style.lineHeight) || Number.parseFloat(style.fontSize) * 1.5
  const extra = Number.parseFloat(style.paddingTop) + Number.parseFloat(style.paddingBottom)
  const lowest = line * props.rows + extra
  const highest = line * Math.max(props.maxRows, props.rows) + extra
  element.style.height = 'auto'
  const wanted = Math.min(Math.max(element.scrollHeight, lowest), highest)
  element.style.height = `${wanted}px`
  element.style.overflowY = element.scrollHeight > highest + 1 ? 'auto' : 'hidden'
}

// A narrower field wraps more lines: fit again when the width changes.
let observer: ResizeObserver | undefined
let width = 0

onMounted(() => {
  fit()
  if (!input.value || typeof ResizeObserver === 'undefined') return
  observer = new ResizeObserver(([entry]) => {
    const next = entry?.contentRect.width ?? 0
    if (next === width) return
    width = next
    fit()
  })
  observer.observe(input.value)
})

onBeforeUnmount(() => observer?.disconnect())

watch(model, () => nextTick(fit))
watch(
  () => [props.rows, props.maxRows],
  () => nextTick(fit),
)
</script>

<template>
  <div class="field">
    <label class="field__label" :for="id">{{ label }}</label>
    <div class="field__box textarea" :class="{ 'field__box--invalid': error }">
      <textarea
        :id="id"
        ref="input"
        v-model="model"
        class="field__input textarea__input"
        :rows="rows"
        :maxlength="maxlength"
        :placeholder="placeholder"
        :disabled="disabled"
        :aria-invalid="error ? true : undefined"
        :aria-describedby="error || hint ? `${id}-note` : undefined"
      />
    </div>
    <div v-if="error || hint || maxlength !== undefined" class="textarea__foot">
      <p v-if="error || hint" :id="`${id}-note`" class="field__note" :class="{ 'field__note--error': error }">
        {{ error || hint }}
      </p>
      <span v-if="maxlength !== undefined" class="field__note textarea__count">
        {{ model.length }} / {{ maxlength }}
      </span>
    </div>
  </div>
</template>

<style scoped>
.textarea {
  height: auto;
  align-items: stretch;
  padding: 8px 10px;
}

.textarea__input {
  min-height: 2.6em;
  line-height: 1.5;
  resize: none;
}

.textarea__foot {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.textarea__count {
  flex: 0 0 auto;
  margin-left: auto;
  font-variant-numeric: tabular-nums;
}
</style>
