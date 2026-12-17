<script setup lang="ts">
// Keep the cited passages even when a file is removed from the next message.
import { computed, ref, useId } from 'vue'
import { useI18n } from 'vue-i18n'
import AttachmentList from './AttachmentList.vue'
import ContextMeter, { type ContextSegment } from './ContextMeter.vue'

export interface AnswerCitation {
  id: string
  claim: string
  file: string
  line: number
  excerpt: string
}

export interface ContextFile {
  id: string
  name: string
  tokens: number | null
}

const props = defineProps<{
  model: string | null
  limit: number | null
  /** Reported by the model for the completed answer. */
  measured: number | null
  citations: AnswerCitation[]
  /** The next message without files. Null means no estimate. */
  historyEstimate: number | null
  attachments: ContextFile[]
}>()

const emit = defineEmits<{ remove: [id: string] }>()
const { t, n } = useI18n()
const uid = useId()
const picked = ref<string>()
const estimate = ref<HTMLParagraphElement>()

function known(value: number | null): value is number {
  return value !== null && Number.isSafeInteger(value) && value >= 0
}

const format = (count: number | null) =>
  known(count) ? t('agents.answerContext.tokens', { count: n(count) }) : t('agents.answerContext.unavailable')

const segments = computed(() => {
  if (!known(props.historyEstimate)) return null
  const parts: ContextSegment[] = [{ label: t('agents.answerContext.history'), tokens: props.historyEstimate }]
  for (const file of props.attachments) {
    if (!known(file.tokens)) return null
    parts.push({ label: file.name, tokens: file.tokens })
  }
  return parts
})
const total = computed(() => segments.value?.reduce((sum, part) => sum + part.tokens, 0) ?? null)
const items = computed(() => props.attachments.map(({ id, name, tokens }) => ({ id, name, size: format(tokens) })))

function remove(id: string) {
  estimate.value?.focus({ preventScroll: true })
  emit('remove', id)
}
</script>

<template>
  <div data-slot="answer-context" class="answer">
    <dl>
      <div>
        <dt>{{ t('agents.answerContext.model') }}</dt>
        <dd>{{ model || t('agents.answerContext.unavailable') }}</dd>
      </div>
      <div>
        <dt>{{ t('agents.answerContext.measured') }}</dt>
        <dd>{{ format(measured) }}</dd>
      </div>
    </dl>
    <div class="answer__claims">
      <div v-for="(source, i) in citations" :key="source.id">
        <p>
          {{ source.claim }}
          <button
            type="button"
            class="answer__citation"
            :aria-label="t('agents.answerContext.citation', { index: i + 1, file: source.file, line: source.line })"
            :aria-controls="uid + '-' + i"
            :aria-expanded="picked === source.id"
            @click="picked = picked === source.id ? undefined : source.id"
          >
            {{ i + 1 }}
          </button>
        </p>
        <figure :hidden="picked !== source.id" :id="uid + '-' + i">
          <figcaption>{{ source.file }}#{{ source.line }}</figcaption>
          <blockquote>{{ source.excerpt }}</blockquote>
        </figure>
      </div>
    </div>
    <div class="answer__files">
      <div class="answer__estimate">
        <p ref="estimate" role="status" tabindex="-1">
          <span>{{ t('agents.answerContext.estimate') }}</span> <strong>{{ format(total) }}</strong>
        </p>
        <ContextMeter
          v-if="segments && known(total) && known(limit) && limit > 0"
          :segments="segments"
          :limit="limit"
        />
      </div>
      <AttachmentList variant="list" :items="items" removable @remove="remove" />
    </div>
  </div>
</template>

<style scoped>
.answer {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 16px;
  font-size: 0.875rem;
  font-variant-numeric: tabular-nums;
}
.answer dl,
.answer__estimate {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 32px;
}
.answer dl,
.answer p,
.answer dd,
.answer blockquote {
  margin: 0;
}
.answer dt,
.answer__estimate span,
.answer figcaption {
  color: hsl(var(--muted));
}
.answer dd {
  font-weight: 600;
}
.answer__files,
.answer__claims {
  display: grid;
  gap: 8px;
}
.answer__files {
  border-top: 1px solid hsl(var(--line));
  padding-top: 12px;
}
.answer__estimate {
  align-items: center;
  justify-content: space-between;
}
.answer__estimate strong {
  white-space: nowrap;
}
.answer__citation {
  min-width: 24px;
  min-height: 24px;
  border: none;
  border-radius: 999px;
  color: inherit;
  background: hsl(var(--fg) / 10%);
  cursor: pointer;
}
.answer__citation:hover,
.answer__citation[aria-expanded='true'] {
  background: hsl(var(--accent));
  color: hsl(var(--accent-fg));
}
.answer figure {
  margin: 8px 0 0;
  padding: 8px 12px;
  border-left: 2px solid hsl(var(--accent));
  background: hsl(var(--fg) / 5%);
  overflow-wrap: anywhere;
}
.answer figcaption {
  margin-bottom: 4px;
  font-family: monospace;
}
</style>
