<script setup lang="ts">
// A tool call in one line: the tool's name, what it does, how it went and how long it took. The line
// folds open to the arguments and the result, with a copy button, and to the error with a retry.
// After the Tool Call Card of affectUI and the Tool Result of beUI (MIT).
import { Ban, Check, ChevronDown, CircleAlert, CircleCheck, Copy, LoaderCircle, RotateCw, Wrench } from '@lucide/vue'
import { CollapsibleContent, CollapsibleRoot, CollapsibleTrigger } from 'reka-ui'
import { useI18n } from 'vue-i18n'
import AppButton from './AppButton.vue'
import { useCopied } from './shared/clipboard'
import './shared/agent.css'

export type ToolCallStatus = 'running' | 'success' | 'error' | 'cancelled'

withDefaults(
  defineProps<{
    /** The tool's name, as the model calls it. */
    name: string
    /** What this call does, in a few words. */
    summary?: string
    status?: ToolCallStatus
    /** How long it took, written out: "1.5 s". */
    duration?: string
    /** The arguments, as text (JSON, most often). */
    input?: string
    /** The result, as text. */
    output?: string
    /** Why the call failed. */
    error?: string
    /** Shows a button to run the call again under the error. */
    retryable?: boolean
  }>(),
  {
    status: 'running',
  },
)

const { t } = useI18n()

const emit = defineEmits<{
  retry: []
}>()

const open = defineModel<boolean>('open', { default: false })
const { copied, copy, failed } = useCopied()
</script>

<template>
  <CollapsibleRoot v-model:open="open" class="tool" :data-status="status">
    <CollapsibleTrigger class="tool__trigger">
      <span class="tool__icon">
        <!-- Replaces the wrench. -->
        <slot name="icon">
          <Wrench :size="14" aria-hidden="true" />
        </slot>
      </span>
      <span class="tool__name">{{ name }}</span>
      <span class="tool__summary">{{ summary }}</span>
      <span class="tool__state">
        <LoaderCircle v-if="status === 'running'" class="tool__spin" :size="14" aria-hidden="true" />
        <CircleCheck v-else-if="status === 'success'" class="tool__ok" :size="14" aria-hidden="true" />
        <CircleAlert v-else-if="status === 'error'" class="tone-danger" :size="14" aria-hidden="true" />
        <Ban v-else :size="14" aria-hidden="true" />
        <span :class="status === 'error' ? 'tool__failed tone-danger' : 'visually-hidden'">{{
          t(`agents.tool.states.${status}`)
        }}</span>
        <span v-if="duration" class="tool__duration">{{ duration }}</span>
      </span>
      <ChevronDown class="fold-chevron tool__icon" :size="14" aria-hidden="true" />
    </CollapsibleTrigger>
    <CollapsibleContent class="fold">
      <div class="tool__body">
        <section v-if="input !== undefined" class="tool__section">
          <div class="tool__head">
            <h4 class="tool__title">{{ t('agents.tool.arguments') }}</h4>
          </div>
          <pre class="code-box tool__box" tabindex="0">{{ input }}</pre>
        </section>
        <section v-if="output !== undefined" class="tool__section">
          <div class="tool__head">
            <h4 class="tool__title">{{ t('agents.tool.result') }}</h4>
            <button
              type="button"
              class="icon-btn"
              :class="{ 'icon-btn--done': copied, 'icon-btn--failed': failed }"
              :aria-label="t('common.copy')"
              :title="t('common.copy')"
              @click="copy(output)"
            >
              <component :is="copied ? Check : failed ? CircleAlert : Copy" :size="13" aria-hidden="true" />
            </button>
          </div>
          <pre class="code-box tool__box" tabindex="0">{{ output }}</pre>
        </section>
        <div v-if="error" class="tool__error" role="alert">
          <CircleAlert :size="15" aria-hidden="true" />
          <p>{{ error }}</p>
          <AppButton v-if="retryable" size="sm" @click="emit('retry')">
            <RotateCw :size="13" aria-hidden="true" />
            {{ t('agents.tool.retry') }}
          </AppButton>
        </div>
        <!-- Anything else the call has to show. -->
        <slot />
        <span class="visually-hidden" role="status">{{
          copied ? t('common.copied') : failed ? t('common.copyFailed') : ''
        }}</span>
      </div>
    </CollapsibleContent>
  </CollapsibleRoot>
</template>

<style scoped>
.tool {
  overflow: hidden;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius-lg);
  background: hsl(var(--panel) / var(--panel-alpha));
  font-size: 0.86rem;
}

.tool__trigger {
  display: flex;
  width: 100%;
  align-items: center;
  padding: 8px 12px;
  border: 0;
  background: transparent;
  gap: 8px;
  text-align: start;
}

.tool__trigger:hover {
  background: hsl(var(--fg) / 5%);
}

.tool__trigger:focus-visible {
  outline-offset: -2px;
}

.tool__icon {
  display: flex;
  flex: 0 0 auto;
  color: hsl(var(--muted));
}

/* In a narrow place the name gives way before the state does. */
.tool__name {
  overflow: hidden;
  min-width: 0;
  flex: 0 1 auto;
  font-family: var(--font-mono);
  font-size: 0.78rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tool__summary {
  overflow: hidden;
  min-width: 0;
  flex: 1 100 0;
  color: hsl(var(--muted));
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tool__state {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  color: hsl(var(--muted));
  gap: 6px;
}

.tool__spin {
  animation: agent-spin 1s linear infinite;
}

.tool__ok {
  color: hsl(var(--success));
}

.tool__failed,
.tool__duration {
  font-size: 0.76rem;
  font-variant-numeric: tabular-nums;
}

.tool__body {
  display: grid;
  padding: 12px;
  border-top: 1px solid hsl(var(--line));
  gap: 12px;
  grid-template-columns: minmax(0, 1fr);
}

.tool__section {
  display: grid;
  gap: 6px;
  grid-template-columns: minmax(0, 1fr);
}

.tool__head {
  display: flex;
  height: 24px;
  align-items: center;
  justify-content: space-between;
}

.tool__title {
  margin: 0;
  color: hsl(var(--muted));
  font-size: 0.7rem;
  font-weight: 500;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.tool__box {
  max-height: 220px;
  padding: 10px;
  border-radius: var(--radius);
}

.tool__error {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  padding: 8px 10px;
  border-radius: var(--radius);
  background: hsl(var(--danger) / 12%);
  color: color-mix(in srgb, hsl(var(--danger)) 62%, hsl(var(--fg)));
  gap: 8px;
}

.tool__error p {
  min-width: 0;
  flex: 1 1 160px;
  margin: 0;
}

@media (prefers-reduced-motion: reduce) {
  .tool__spin {
    animation: none;
  }
}
</style>
