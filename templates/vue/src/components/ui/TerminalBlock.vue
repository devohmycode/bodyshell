<script setup lang="ts">
// A command the agent runs and what it prints: the output keeps its colours, the view follows it
// while the reader stays at the bottom, and the heading ends on the exit code. A spinner shows
// while it runs; a copy button, and a clear button (with `clearable`).
// After the Terminal block of assistant-ui (MIT) and the Terminal of AI Elements and AI Elements Vue (Apache
// 2.0).
import { Check, CircleAlert, Copy, LoaderCircle, Terminal, Trash2 } from '@lucide/vue'
import { computed, nextTick, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { parseAnsi, stripAnsi } from './shared/ansi'
import { useCopied } from './shared/clipboard'
import './shared/agent.css'

export type TerminalStatus = 'running' | 'success' | 'error'

const props = withDefaults(
  defineProps<{
    /** The command, shown after a prompt on the first line. */
    command?: string
    /** What the command printed so far, colour codes included. */
    output: string
    status?: TerminalStatus
    exitCode?: number
    title?: string
    /** Any CSS length from which the output scrolls. */
    maxHeight?: string
    /** Shows a button that asks to empty the output. */
    clearable?: boolean
  }>(),
  {
    status: 'running',
    maxHeight: '280px',
  },
)

const { t } = useI18n()
const titleText = computed(() => props.title ?? t('agents.terminal.title'))

const emit = defineEmits<{
  clear: []
}>()

const { copied, copy, failed } = useCopied()
const view = ref<HTMLElement>()
// The view follows the output as long as the reader has not scrolled up.
let following = true

const runs = computed(() => parseAnsi(props.output))
const code = computed(() => props.exitCode ?? (props.status === 'error' ? 1 : 0))

function onScroll() {
  const element = view.value
  if (element) following = element.scrollHeight - element.scrollTop - element.clientHeight < 24
}

watch(
  () => props.output,
  async () => {
    await nextTick()
    const element = view.value
    if (element && following) element.scrollTop = element.scrollHeight
  },
  { immediate: true },
)
</script>

<template>
  <div class="terminal" :data-status="status">
    <div class="terminal__head">
      <Terminal class="terminal__icon" :size="14" aria-hidden="true" />
      <span class="terminal__title">{{ titleText }}</span>
      <span class="terminal__state" role="status">
        <template v-if="status === 'running'">
          <LoaderCircle class="terminal__spin" :size="12" aria-hidden="true" />
          {{ t('agents.terminal.running') }}
        </template>
        <span v-else :class="status === 'error' ? 'tone-danger' : 'tone-success'">{{
          t('agents.terminal.exitCode', { code })
        }}</span>
      </span>
      <span class="terminal__actions">
        <button
          type="button"
          class="icon-btn"
          :class="{ 'icon-btn--done': copied, 'icon-btn--failed': failed }"
          :aria-label="t('common.copy')"
          :title="t('common.copy')"
          @click="copy(stripAnsi(output))"
        >
          <component :is="copied ? Check : failed ? CircleAlert : Copy" :size="13" aria-hidden="true" />
        </button>
        <button
          v-if="clearable"
          type="button"
          class="icon-btn"
          :aria-label="t('agents.terminal.clear')"
          :title="t('agents.terminal.clear')"
          @click="emit('clear')"
        >
          <Trash2 :size="13" aria-hidden="true" />
        </button>
      </span>
    </div>
    <!-- A box that scrolls takes the keyboard's focus, to be scrolled by it. -->
    <div ref="view" class="code-box terminal__view" tabindex="0" :style="{ maxHeight }" @scroll="onScroll">
      <span v-if="command !== undefined" class="terminal__command">
        <span class="terminal__prompt" aria-hidden="true">{{ '$ ' }}</span>
        <span class="terminal__typed">{{ command }}</span>
      </span>
      <span
        v-for="(run, index) in runs"
        :key="index"
        :class="[
          run.color ? `terminal__run--${run.color}` : undefined,
          { 'terminal__run--bold': run.bold, 'terminal__run--dim': run.dim },
        ]"
        >{{ run.text }}</span
      >
      <span v-if="status === 'running'" class="terminal__caret" aria-hidden="true" />
    </div>
    <span class="visually-hidden" role="status">{{
      copied ? t('common.copied') : failed ? t('common.copyFailed') : ''
    }}</span>
  </div>
</template>

<style scoped>
.terminal {
  display: grid;
  overflow: hidden;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius-lg);
  background: hsl(var(--panel) / var(--panel-alpha));
  font-size: 0.88rem;
  grid-template-columns: minmax(0, 1fr);
}

.terminal__head {
  display: flex;
  height: 36px;
  align-items: center;
  padding: 0 6px 0 12px;
  border-bottom: 1px solid hsl(var(--line));
  gap: 8px;
}

.terminal__icon {
  flex: 0 0 auto;
  color: hsl(var(--muted));
}

.terminal__title {
  overflow: hidden;
  min-width: 0;
  flex: 1;
  font-size: 0.75rem;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.terminal__state {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  color: hsl(var(--muted));
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
  gap: 6px;
}

.terminal__spin {
  animation: agent-spin 1s linear infinite;
}

.terminal__actions {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
}

.terminal__view {
  padding: 10px 12px;
  font-size: 0.75rem;
  white-space: pre;
}

.terminal__command {
  display: block;
}

.terminal__prompt {
  color: hsl(var(--muted));
  user-select: none;
}

.terminal__typed,
.terminal__run--bold {
  font-weight: 600;
}

.terminal__run--dim {
  opacity: 0.7;
}

/* The terminal's colours lean on the text's colour, so that they stay
   readable on the light surface as on the dark one. */
.terminal__run--red {
  color: color-mix(in srgb, hsl(var(--danger)) 70%, hsl(var(--fg)));
}

.terminal__run--green {
  color: color-mix(in srgb, hsl(var(--success)) 65%, hsl(var(--fg)));
}

.terminal__run--yellow {
  color: color-mix(in srgb, hsl(var(--warning)) 65%, hsl(var(--fg)));
}

.terminal__run--blue {
  color: color-mix(in srgb, hsl(215deg 85% 55%) 70%, hsl(var(--fg)));
}

.terminal__run--magenta {
  color: color-mix(in srgb, hsl(300deg 60% 52%) 70%, hsl(var(--fg)));
}

.terminal__run--cyan {
  color: color-mix(in srgb, hsl(190deg 75% 42%) 65%, hsl(var(--fg)));
}

.terminal__run--gray {
  color: hsl(var(--muted));
}

.terminal__caret {
  display: inline-block;
  width: 6px;
  height: 14px;
  margin-left: 1px;
  animation: terminal-blink 1.2s steps(2, start) infinite;
  background: hsl(var(--fg) / 70%);
  transform: translateY(2px);
}

@keyframes terminal-blink {
  to {
    visibility: hidden;
  }
}

@media (prefers-reduced-motion: reduce) {
  .terminal__spin,
  .terminal__caret {
    animation: none;
  }
}
</style>
