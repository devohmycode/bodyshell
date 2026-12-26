<script setup lang="ts">
// The agent stops to ask: a question, answers to pick from (several with `multiple`), room for an
// answer of one's own (with `allowOther`) and a button to skip (with `skippable`). Once answered,
// the card folds to a receipt of the question and the answer.
// After the Option list and Question flow of assistant-ui (MIT) and the Question of AI Elements and AI Elements
// Vue (Apache 2.0).
import { CircleCheck, MessageCircleQuestion } from '@lucide/vue'
import { computed, ref, useId } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from './AppButton.vue'
import './shared/agent.css'

export interface QuestionOption {
  value: string
  label: string
  /** A line under the label: what picking it leads to. */
  description?: string
}

const props = defineProps<{
  question: string
  description?: string
  options: QuestionOption[]
  /** Several answers can be picked. */
  multiple?: boolean
  /** Adds a field for an answer that is not in the list. */
  allowOther?: boolean
  /** The answer given, in words; with it, the card is a receipt. */
  answer?: string
  /** Shows a button to leave the question unanswered. */
  skippable?: boolean
}>()

const { t } = useI18n()

const emit = defineEmits<{
  /** The values picked and the free answer, if any. */
  submit: [values: string[], other: string | undefined]
  skip: []
}>()

const name = useId()
const picked = ref<string[]>([])
const other = ref('')

const free = computed(() => other.value.trim())
const ready = computed(() => picked.value.length > 0 || free.value !== '')

function toggle(value: string, checked: boolean) {
  if (!props.multiple) picked.value = checked ? [value] : []
  else picked.value = checked ? [...picked.value, value] : picked.value.filter((item) => item !== value)
}

function submit() {
  if (ready.value) emit('submit', picked.value, free.value === '' ? undefined : free.value)
}
</script>

<template>
  <div v-if="answer !== undefined" class="question question--answered" data-state="answered">
    <CircleCheck class="question__done" :size="16" aria-hidden="true" />
    <span class="question__asked">{{ question }}</span>
    <span class="question__answer">
      <span class="visually-hidden">{{ t('agents.question.answered') }} </span>
      {{ answer }}
    </span>
  </div>
  <form v-else class="question" data-state="open" @submit.prevent="submit">
    <fieldset class="question__options">
      <legend class="question__legend">
        <MessageCircleQuestion class="question__icon" :size="16" aria-hidden="true" />
        <span class="question__heading">
          <span class="question__title">{{ question }}</span>
          <span v-if="description" class="question__description">{{ description }}</span>
        </span>
      </legend>
      <label v-for="option in options" :key="option.value" class="question__option">
        <input
          class="question__input visually-hidden"
          :type="multiple ? 'checkbox' : 'radio'"
          :name="name"
          :value="option.value"
          :checked="picked.includes(option.value)"
          @change="toggle(option.value, ($event.target as HTMLInputElement).checked)"
        />
        <span
          class="question__mark"
          :class="multiple ? 'question__mark--box' : 'question__mark--dot'"
          aria-hidden="true"
        >
          <span />
        </span>
        <span class="question__heading">
          <span class="question__title">{{ option.label }}</span>
          <span v-if="option.description" class="question__description">{{ option.description }}</span>
        </span>
      </label>
    </fieldset>
    <input
      v-if="allowOther"
      v-model="other"
      class="question__other"
      type="text"
      :aria-label="t('agents.question.other')"
      :placeholder="t('agents.question.other')"
    />
    <div class="question__actions">
      <AppButton v-if="skippable" variant="ghost" size="sm" @click="emit('skip')">{{
        t('agents.question.skip')
      }}</AppButton>
      <AppButton variant="primary" size="sm" type="submit" :disabled="!ready">{{
        t('agents.question.submit')
      }}</AppButton>
    </div>
  </form>
</template>

<style scoped>
.question {
  display: grid;
  padding: 12px;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius-lg);
  background: hsl(var(--panel) / var(--panel-alpha));
  font-size: 0.88rem;
  gap: 12px;
  grid-template-columns: minmax(0, 1fr);
}

.question--answered {
  padding: 10px 12px;
  animation: agent-rise 0.2s ease-out;
  gap: 2px 8px;
  grid-template-columns: auto minmax(0, 1fr);
}

.question__done {
  margin-top: 2px;
  color: hsl(var(--success));
}

.question__asked {
  color: hsl(var(--muted));
}

.question__answer {
  font-weight: 500;
  grid-column: 2;
  overflow-wrap: anywhere;
}

.question__options {
  display: grid;
  min-width: 0;
  padding: 0;
  border: 0;
  margin: 0;
  gap: 6px;
  grid-template-columns: minmax(0, 1fr);
}

.question__legend {
  display: flex;
  padding: 0;
  margin-bottom: 8px;
  gap: 8px;
}

.question__icon {
  flex: 0 0 auto;
  margin-top: 2px;
  color: hsl(var(--muted));
}

.question__heading {
  display: grid;
  gap: 2px;
}

.question__title {
  font-weight: 500;
}

.question__description {
  color: hsl(var(--muted));
}

.question__option {
  position: relative;
  display: grid;
  align-items: start;
  padding: 8px 10px;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius);
  column-gap: 10px;
  cursor: pointer;
  grid-template-columns: auto minmax(0, 1fr);
  transition:
    background 0.15s ease-out,
    border-color 0.15s ease-out;
}

.question__option:hover {
  background: hsl(var(--fg) / 5%);
}

.question__option:has(:checked) {
  border-color: hsl(var(--accent));
  background: hsl(var(--accent) / 10%);
}

.question__option:has(:focus-visible) {
  outline: 2px solid hsl(var(--accent) / 70%);
  outline-offset: 2px;
}

.question__mark {
  display: flex;
  width: 16px;
  height: 16px;
  align-items: center;
  justify-content: center;
  border: 1px solid hsl(var(--field-line));
  margin-top: 2px;
  background: hsl(var(--bg));
  transition:
    background 0.15s ease-out,
    border-color 0.15s ease-out;
}

.question__mark--dot {
  border-radius: 999px;
}

.question__mark--box {
  border-radius: 5px;
}

.question__mark span {
  background: hsl(var(--accent-fg));
  transform: scale(0);
  transition: transform 0.15s ease-out;
}

.question__mark--dot span {
  width: 6px;
  height: 6px;
  border-radius: 999px;
}

.question__mark--box span {
  width: 8px;
  height: 8px;
  border-radius: 2px;
}

.question__input:checked + .question__mark {
  border-color: hsl(var(--accent));
  background: hsl(var(--accent));
}

.question__input:checked + .question__mark span {
  transform: scale(1);
}

.question__other {
  height: 32px;
  padding: 0 10px;
  border: 1px solid hsl(var(--field-line));
  border-radius: var(--radius);
  background: transparent;
  color: inherit;
  font: inherit;
}

.question__other::placeholder {
  color: hsl(var(--muted));
}

.question__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}

@media (prefers-reduced-motion: reduce) {
  .question--answered {
    animation: none;
  }

  .question__mark,
  .question__mark span {
    transition: none;
  }
}
</style>
