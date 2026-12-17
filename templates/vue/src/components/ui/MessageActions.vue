<script setup lang="ts">
// What can be done with an answer, in a quiet row under it: copy, ask again, and say whether it
// helped with a thumb up or down. Each shows only when it is wanted, and more buttons can be added.
// After the Message Actions of affectUI (MIT).
import { useI18n } from 'vue-i18n'
import { Check, CircleAlert, Copy, RotateCw, ThumbsDown, ThumbsUp } from '@lucide/vue'
import { useCopied } from './shared/clipboard'
import './shared/agent.css'

export type Feedback = 'helpful' | 'not-helpful' | null

defineProps<{
  /** What the copy button copies; without it, no copy button. */
  text?: string
  /** Shows the "ask again" button. */
  regenerable?: boolean
  /** Names the group for a screen reader. */
  label?: string
}>()

const { t } = useI18n()

const emit = defineEmits<{
  regenerate: []
}>()

/** The reader's opinion; leave the model out to hide the two thumbs. */
const feedback = defineModel<Feedback | undefined>('feedback')
const { copied, copy, failed } = useCopied()

function rate(value: 'helpful' | 'not-helpful') {
  feedback.value = feedback.value === value ? null : value
}
</script>

<template>
  <div class="actions" role="group" :aria-label="label ?? t('agents.messageActions.label')">
    <button
      v-if="text !== undefined"
      type="button"
      class="icon-btn"
      :class="{ 'icon-btn--done': copied, 'icon-btn--failed': failed }"
      :aria-label="t('common.copy')"
      :title="t('common.copy')"
      @click="copy(text)"
    >
      <component :is="copied ? Check : failed ? CircleAlert : Copy" :size="14" aria-hidden="true" />
    </button>
    <button
      v-if="regenerable"
      type="button"
      class="icon-btn"
      :aria-label="t('agents.messageActions.retry')"
      :title="t('agents.messageActions.retry')"
      @click="emit('regenerate')"
    >
      <RotateCw :size="14" aria-hidden="true" />
    </button>
    <template v-if="feedback !== undefined">
      <button
        type="button"
        class="icon-btn"
        :aria-label="t('agents.messageActions.helpful')"
        :title="t('agents.messageActions.helpful')"
        :aria-pressed="feedback === 'helpful'"
        @click="rate('helpful')"
      >
        <ThumbsUp :size="14" :fill="feedback === 'helpful' ? 'currentColor' : 'none'" aria-hidden="true" />
      </button>
      <button
        type="button"
        class="icon-btn"
        :aria-label="t('agents.messageActions.unhelpful')"
        :title="t('agents.messageActions.unhelpful')"
        :aria-pressed="feedback === 'not-helpful'"
        @click="rate('not-helpful')"
      >
        <ThumbsDown :size="14" :fill="feedback === 'not-helpful' ? 'currentColor' : 'none'" aria-hidden="true" />
      </button>
    </template>
    <!-- More buttons, with the `icon-btn` class. -->
    <slot />
    <span class="visually-hidden" role="status">{{
      copied ? t('common.copied') : failed ? t('common.copyFailed') : ''
    }}</span>
  </div>
</template>

<style scoped>
.actions {
  display: inline-flex;
  align-items: center;
  gap: 2px;
}
</style>
