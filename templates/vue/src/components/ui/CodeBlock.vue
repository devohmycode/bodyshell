<script setup lang="ts">
// Code to read and to copy: a header with the file's name or the language and a copy button, line
// numbers, lines picked out, long lines that scroll or wrap, and a small built-in colorizer. A tag
// shows while the code is still arriving.
// After the Code Block of affectUI and of beUI (MIT).
import { Check, CircleAlert, Copy } from '@lucide/vue'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useCopied } from './shared/clipboard'
import { tokenize } from './shared/highlight'
import './shared/agent.css'

const props = withDefaults(
  defineProps<{
    code: string
    /** "ts", "vue", "css", "json", "bash", "python"…; an unknown language is left plain. */
    language?: string
    filename?: string
    lineNumbers?: boolean
    /** The lines to set apart, counted from 1. */
    highlightLines?: number[]
    /** Any CSS length from which the code scrolls. */
    maxHeight?: string
    /** Breaks the long lines instead of scrolling sideways. */
    wrap?: boolean
    status?: 'complete' | 'streaming'
  }>(),
  {
    language: '',
    maxHeight: '320px',
    status: 'complete',
  },
)

const { t } = useI18n()

const { copied, copy, failed } = useCopied()
const lines = computed(() => tokenize(props.code, props.language))
</script>

<template>
  <figure class="code" :data-status="status">
    <figcaption class="code__head">
      <span class="code__name">{{ filename ?? language }}</span>
      <span v-if="status === 'streaming'" class="shimmer code__writing">{{ t('agents.writing') }}</span>
      <button
        type="button"
        class="icon-btn"
        :class="{ 'icon-btn--done': copied, 'icon-btn--failed': failed }"
        :aria-label="t('common.copy')"
        :title="t('common.copy')"
        @click="copy(code)"
      >
        <component :is="copied ? Check : failed ? CircleAlert : Copy" :size="13" aria-hidden="true" />
      </button>
    </figcaption>
    <pre
      class="code-box code__body"
      :class="{ 'code__body--wrap': wrap }"
      :style="{ maxHeight }"
      tabindex="0"
    ><code><span
      v-for="(line, index) in lines"
      :key="index"
      class="code__line"
      :class="{ 'code__line--marked': highlightLines?.includes(index + 1) }"
    ><span v-if="lineNumbers" class="code__number" aria-hidden="true">{{ index + 1 }}</span><span><span
      v-for="(token, at) in line"
      :key="at"
      :class="`code__token--${token.kind}`"
    >{{ token.text }}</span>{{ '\n' }}</span></span></code></pre>
    <span class="visually-hidden" role="status">{{
      copied ? t('common.copied') : failed ? t('common.copyFailed') : ''
    }}</span>
  </figure>
</template>

<style scoped>
.code {
  overflow: hidden;
  margin: 0;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius-lg);
  background: hsl(var(--panel) / var(--panel-alpha));
}

.code__head {
  display: flex;
  height: 34px;
  align-items: center;
  padding: 0 8px 0 12px;
  border-bottom: 1px solid hsl(var(--line));
  gap: 8px;
}

.code__name {
  overflow: hidden;
  min-width: 0;
  flex: 1;
  color: hsl(var(--muted));
  font-family: var(--font-mono);
  font-size: 0.76rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.code__writing {
  font-size: 0.76rem;
}

.code__body {
  padding: 10px 0;
}

.code__line {
  display: flex;
  padding: 0 12px;
}

.code__line--marked {
  background: hsl(var(--accent) / 16%);
  box-shadow: inset 2px 0 hsl(var(--accent));
}

.code__body--wrap .code__line {
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

.code__number {
  width: 2.2em;
  flex: 0 0 auto;
  padding-right: 12px;
  color: hsl(var(--muted) / 70%);
  text-align: end;
  user-select: none;
}

/* The tokens' colours lean toward the text's, to stay readable in both themes. */
.code__token--comment {
  color: hsl(var(--muted));
  font-style: italic;
}

.code__token--string {
  color: color-mix(in srgb, hsl(var(--success)) 65%, hsl(var(--fg)));
}

.code__token--number {
  color: color-mix(in srgb, hsl(var(--warning)) 65%, hsl(var(--fg)));
}

.code__token--keyword {
  color: color-mix(in srgb, hsl(265 85% 66%) 42%, hsl(var(--fg)));
}

.code__token--property {
  color: color-mix(in srgb, hsl(205 80% 50%) 65%, hsl(var(--fg)));
}
</style>
