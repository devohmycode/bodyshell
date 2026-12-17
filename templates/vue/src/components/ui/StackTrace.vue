<script setup lang="ts">
// A failure and where it happened: the kind of error and its message, then the calls that led to
// it, read from a raw trace and folded under a count. Calls inside libraries step back, and a
// button copies the trace. With `linkable`, each call's place asks to be opened.
// After the Stack Trace of AI Elements and AI Elements Vue (Apache 2.0).
import { Check, ChevronDown, CircleAlert, Copy } from '@lucide/vue'
import { CollapsibleContent, CollapsibleRoot, CollapsibleTrigger } from 'reka-ui'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useCopied } from './shared/clipboard'
import './shared/agent.css'

export interface StackFrame {
  /** The function, when the trace names it. */
  fn?: string
  file?: string
  line?: number
  column?: number
  /** A call made inside a library or the runtime. */
  internal: boolean
  raw: string
}

const props = withDefaults(
  defineProps<{
    /** The trace as it was thrown: `error.stack`. */
    trace: string
    /** Makes each call's place a button that asks to open it. */
    linkable?: boolean
    /** Any CSS length from which the calls scroll. */
    maxHeight?: string
  }>(),
  {
    maxHeight: '240px',
  },
)

const { t } = useI18n()

const emit = defineEmits<{
  frame: [frame: StackFrame]
}>()

const open = defineModel<boolean>('open', { default: true })
const { copied, copy, failed } = useCopied()

const PLACE = /^(.*?):(\d+)(?::(\d+))?$/
const INTERNAL = /(^|[\\/])node_modules[\\/]|^node:|^internal[\\/]|<anonymous>/

function frameOf(raw: string, fn: string | undefined, place: string): StackFrame {
  const at = PLACE.exec(place)
  const file = at?.[1] ?? place
  return {
    raw,
    internal: INTERNAL.test(file),
    fn: fn === '' ? undefined : fn,
    file: file === '' ? undefined : file,
    line: at?.[2] === undefined ? undefined : Number(at[2]),
    column: at?.[3] === undefined ? undefined : Number(at[3]),
  }
}

// Reads a trace as V8 and Firefox write them: a heading, then one call per line.
const parsed = computed(() => {
  const heading: string[] = []
  const frames: StackFrame[] = []
  for (const line of props.trace.split('\n')) {
    const raw = line.trim()
    if (raw === '') continue
    const named = /^at\s+(.+?)\s+\((.+)\)$/.exec(raw)
    const bare = /^at\s+(.+)$/.exec(raw)
    const gecko = /^(.*)@(.+:\d+(?::\d+)?)$/.exec(raw)
    if (named !== null) frames.push(frameOf(raw, named[1], named[2] ?? ''))
    else if (bare !== null) frames.push(frameOf(raw, undefined, bare[1] ?? ''))
    else if (gecko !== null) frames.push(frameOf(raw, gecko[1], gecko[2] ?? ''))
    else if (frames.length === 0) heading.push(raw)
  }
  const text = heading.join('\n')
  const kind = /^([A-Za-z_$][\w$.]*(?:Error|Exception))(?::\s*|$)/.exec(text)
  return kind === null
    ? { type: undefined, message: text, frames }
    : { type: kind[1], message: text.slice(kind[0].length), frames }
})

function placeOf(frame: StackFrame) {
  if (frame.file === undefined) return undefined
  return [frame.file, frame.line, frame.column].filter((part) => part !== undefined).join(':')
}
</script>

<template>
  <CollapsibleRoot v-model:open="open" class="stack-trace">
    <div class="stack-trace__head">
      <CircleAlert class="stack-trace__sign tone-danger" :size="16" aria-hidden="true" />
      <p class="stack-trace__message">
        <span v-if="parsed.type" class="stack-trace__type tone-danger"
          >{{ parsed.type }}{{ parsed.message === '' ? '' : ': ' }}</span
        >{{ parsed.message }}
      </p>
      <button
        type="button"
        class="icon-btn"
        :class="{ 'icon-btn--done': copied, 'icon-btn--failed': failed }"
        :aria-label="t('common.copy')"
        :title="t('common.copy')"
        @click="copy(trace)"
      >
        <component :is="copied ? Check : failed ? CircleAlert : Copy" :size="13" aria-hidden="true" />
      </button>
    </div>
    <template v-if="parsed.frames.length > 0">
      <CollapsibleTrigger class="stack-trace__trigger">
        <ChevronDown class="fold-chevron" :size="14" aria-hidden="true" />
        {{ t('agents.stack.calls', parsed.frames.length) }}
      </CollapsibleTrigger>
      <CollapsibleContent class="fold">
        <!-- A box that scrolls takes the keyboard's focus, to be scrolled by it. -->
        <ol class="code-box stack-trace__frames" tabindex="0" :style="{ maxHeight }">
          <li
            v-for="(frame, index) in parsed.frames"
            :key="index"
            class="stack-trace__frame"
            :data-internal="frame.internal ? '' : undefined"
          >
            <span v-if="frame.fn">{{ frame.fn }}</span>
            <template v-if="placeOf(frame)">
              <button
                v-if="linkable && !frame.internal"
                type="button"
                class="stack-trace__place stack-trace__place--link"
                @click="emit('frame', frame)"
              >
                {{ placeOf(frame) }}
              </button>
              <span v-else class="stack-trace__place">{{ placeOf(frame) }}</span>
            </template>
            <span v-if="!frame.fn && !placeOf(frame)">{{ frame.raw }}</span>
          </li>
        </ol>
      </CollapsibleContent>
    </template>
    <span class="visually-hidden" role="status">{{
      copied ? t('common.copied') : failed ? t('common.copyFailed') : ''
    }}</span>
  </CollapsibleRoot>
</template>

<style scoped>
.stack-trace {
  display: grid;
  overflow: hidden;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius-lg);
  background: hsl(var(--panel) / var(--panel-alpha));
  font-size: 0.88rem;
  grid-template-columns: minmax(0, 1fr);
}

.stack-trace__head {
  display: flex;
  align-items: flex-start;
  padding: 10px 8px 10px 12px;
  background: hsl(var(--danger) / 12%);
  gap: 10px;
}

.stack-trace__sign {
  flex: 0 0 auto;
  margin-top: 2px;
}

.stack-trace__message {
  min-width: 0;
  flex: 1;
  margin: 0;
  font-family: var(--font-mono);
  font-size: 0.75rem;
  line-height: 1.65;
  overflow-wrap: anywhere;
}

.stack-trace__type {
  font-weight: 600;
}

.stack-trace__trigger {
  display: flex;
  width: 100%;
  align-items: center;
  padding: 6px 12px;
  border: 0;
  border-top: 1px solid hsl(var(--line));
  background: transparent;
  color: hsl(var(--muted));
  font-size: 0.75rem;
  gap: 6px;
  text-align: start;
}

.stack-trace__trigger:hover {
  color: hsl(var(--fg));
}

.stack-trace__trigger:focus-visible {
  outline-offset: -2px;
}

.stack-trace__frames {
  display: grid;
  padding: 8px 12px;
  border-top: 1px solid hsl(var(--line));
  font-size: 0.75rem;
  grid-template-columns: minmax(0, 1fr);
  list-style: none;
}

.stack-trace__frame {
  display: flex;
  flex-wrap: wrap;
  column-gap: 8px;
  overflow-wrap: anywhere;
}

/* A call made inside a library stays readable, but steps back. */
.stack-trace__frame[data-internal] {
  color: hsl(var(--muted));
}

.stack-trace__place {
  color: hsl(var(--muted));
}

.stack-trace__place--link {
  padding: 0;
  border: 0;
  border-radius: 3px;
  background: transparent;
  font: inherit;
  text-align: start;
  text-decoration: underline dotted;
  text-underline-offset: 2px;
}

.stack-trace__place--link:hover {
  color: hsl(var(--fg));
}
</style>
