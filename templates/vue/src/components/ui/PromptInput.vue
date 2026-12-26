<script setup lang="ts">
// Where a prompt is written: a field that grows with its text, a menu to add something (with
// `actions`), and a send button that becomes a stop button while an answer is on its way. Enter
// sends, Shift+Enter breaks the line. Slots hold attachments, a model choice, a meter.
// After the Prompt Input of beUI (MIT).
import { ArrowUp, Plus, Square } from '@lucide/vue'
import { computed, nextTick, onMounted, useTemplateRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import DropdownMenu, { type MenuItem } from './DropdownMenu.vue'
import './shared/agent.css'

const props = withDefaults(
  defineProps<{
    placeholder?: string
    /** What the field is, for a screen reader. */
    label?: string
    /** True while a reply is being written: the send button becomes a stop button. */
    loading?: boolean
    disabled?: boolean
    /** What the "+" button offers: a file, an image, a search… */
    actions?: MenuItem[]
    minRows?: number
    maxRows?: number
  }>(),
  {
    minRows: 2,
    maxRows: 8,
  },
)

const { t } = useI18n()
const placeholderText = computed(() => props.placeholder ?? t('agents.prompt.placeholder'))
const labelText = computed(() => props.label ?? t('agents.prompt.label'))

const emit = defineEmits<{
  /** The text to send, trimmed. The field is emptied. */
  submit: [text: string]
  stop: []
  action: [id: string]
}>()

const text = defineModel<string>({ default: '' })
const field = useTemplateRef<HTMLTextAreaElement>('field')
const empty = computed(() => text.value.trim() === '')

const LINE = 24

// The field grows with its text, between `minRows` and `maxRows` lines.
function resize() {
  const element = field.value
  if (!element) return
  element.style.height = 'auto'
  const height = Math.min(Math.max(element.scrollHeight, props.minRows * LINE), props.maxRows * LINE)
  element.style.height = `${height}px`
}

watch(text, () => void nextTick(resize))
onMounted(resize)

function send() {
  if (props.loading || props.disabled || empty.value) return
  emit('submit', text.value.trim())
  text.value = ''
}

function onKeydown(event: KeyboardEvent) {
  // Enter sends; Shift+Enter breaks the line. A composition (IME) keeps its Enter.
  if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return
  event.preventDefault()
  send()
}
</script>

<template>
  <form class="prompt" :class="{ 'prompt--disabled': disabled }" @submit.prevent="send">
    <!-- Over the field: the files joined, a queue. -->
    <div v-if="$slots.attachments" class="prompt__attachments">
      <slot name="attachments" />
    </div>
    <textarea
      ref="field"
      v-model="text"
      class="prompt__field"
      rows="1"
      :placeholder="placeholderText"
      :aria-label="labelText"
      :disabled="disabled"
      @keydown="onKeydown"
    />
    <div class="prompt__bar">
      <DropdownMenu v-if="actions?.length" :items="actions" align="start" @select="emit('action', $event)">
        <button
          type="button"
          class="icon-btn prompt__add"
          :aria-label="t('agents.prompt.add')"
          :title="t('agents.prompt.add')"
          :disabled="disabled"
        >
          <Plus :size="16" aria-hidden="true" />
        </button>
      </DropdownMenu>
      <!-- Beside the "+": the model, the effort. -->
      <slot name="tools" />
      <span class="prompt__spacer" />
      <!-- Before the send button: a context meter, a counter. -->
      <slot name="toolbar" />
      <button
        v-if="loading"
        type="button"
        class="prompt__send"
        :aria-label="t('agents.prompt.stop')"
        :title="t('agents.prompt.stop')"
        @click="emit('stop')"
      >
        <Square :size="12" fill="currentColor" aria-hidden="true" />
      </button>
      <button
        v-else
        type="submit"
        class="prompt__send"
        :aria-label="t('agents.prompt.send')"
        :title="t('agents.prompt.send')"
        :aria-disabled="empty || disabled"
      >
        <ArrowUp :size="16" :stroke-width="2.5" aria-hidden="true" />
      </button>
    </div>
  </form>
</template>

<style scoped>
.prompt {
  display: grid;
  padding: 8px;
  border: 1px solid hsl(var(--field-line));
  border-radius: 16px;
  background: hsl(var(--input) / 70%);
  gap: 6px;
  grid-template-columns: minmax(0, 1fr);
  transition: border-color 0.15s ease-out;
}

.prompt:focus-within {
  border-color: hsl(var(--accent));
  outline: 2px solid hsl(var(--accent) / 35%);
  outline-offset: 1px;
}

.prompt--disabled {
  opacity: 0.6;
}

.prompt__attachments {
  padding: 4px 4px 0;
}

.prompt__field {
  width: 100%;
  min-height: 48px;
  padding: 0 6px;
  border: 0;
  background: transparent;
  font-size: 0.9rem;
  line-height: 24px;
  outline: none;
  resize: none;
}

.prompt__field::placeholder {
  color: hsl(var(--muted));
}

.prompt__bar {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 4px;
}

.prompt__add {
  width: 28px;
  height: 28px;
  border-radius: 999px;
}

.prompt__spacer {
  flex: 1;
}

.prompt__send {
  display: inline-flex;
  width: 28px;
  height: 28px;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: hsl(var(--accent));
  color: hsl(var(--accent-fg));
  transition:
    background 0.15s ease-out,
    opacity 0.15s ease-out;
}

.prompt__send:hover {
  background: hsl(var(--accent) / 85%);
}

.prompt__send[aria-disabled='true'] {
  cursor: default;
  opacity: 0.45;
}
</style>
