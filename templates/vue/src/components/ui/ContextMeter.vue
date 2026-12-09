<script setup lang="ts">
// How full the model's context is: a small ring and a percentage, which open onto what fills it,
// part by part, and a button to compact it (with `compactable`). The ring warns as the limit nears.
// After the Context Meter of beUI (MIT).
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from './AppButton.vue'
import AppPopover from './AppPopover.vue'

export interface ContextSegment {
  label: string
  tokens: number
}

const props = withDefaults(
  defineProps<{
    /** What fills the window: the prompt, the tools, the files, the conversation. */
    segments: ContextSegment[]
    /** The window's size, in tokens. */
    limit: number
    /** Shares of the window from which the meter warns, then alarms. */
    warnAt?: number
    dangerAt?: number
    /** Shows a button to compact the conversation. */
    compactable?: boolean
    compacting?: boolean
  }>(),
  {
    warnAt: 0.8,
    dangerAt: 0.95,
  },
)

const { t, n, locale } = useI18n()

const emit = defineEmits<{
  compact: []
}>()

const COLORS = ['210 70% 55%', '265 60% 62%', '162 50% 45%', '34 80% 52%', '340 65% 58%', '190 60% 45%', '48 80% 50%']

const used = computed(() => props.segments.reduce((sum, segment) => sum + segment.tokens, 0))
const share = computed(() => (props.limit > 0 ? Math.min(used.value / props.limit, 1) : 0))
const percent = computed(() => Math.round(share.value * 100))
const tone = computed(() => (share.value >= props.dangerAt ? 'danger' : share.value >= props.warnAt ? 'warn' : 'calm'))

const SIZE = 16
const RADIUS = 6
const round = 2 * Math.PI * RADIUS

function formatTokens(tokens: number) {
  if (tokens >= 1_000_000) return `${(tokens / 1_000_000).toLocaleString(locale.value, { maximumFractionDigits: 1 })} M`
  if (tokens >= 1000) return `${Math.round(tokens / 1000)} k`
  return String(tokens)
}
</script>

<template>
  <AppPopover side="top" align="end" width="260px">
    <button
      type="button"
      class="context"
      :data-tone="tone"
      :aria-label="t('agents.context.label', { percent: n(percent / 100, 'percent') })"
    >
      <svg :width="SIZE" :height="SIZE" :viewBox="`0 0 ${SIZE} ${SIZE}`" fill="none" aria-hidden="true">
        <circle class="context__ring" :cx="SIZE / 2" :cy="SIZE / 2" :r="RADIUS" stroke-width="2" />
        <circle
          class="context__arc"
          :cx="SIZE / 2"
          :cy="SIZE / 2"
          :r="RADIUS"
          stroke-width="2"
          stroke-linecap="round"
          :stroke-dasharray="`${share * round} ${round}`"
          :transform="`rotate(-90 ${SIZE / 2} ${SIZE / 2})`"
        />
      </svg>
      <span>{{ n(percent / 100, 'percent') }}</span>
    </button>
    <template #content>
      <div class="context__panel">
        <div class="context__head">
          <strong>{{ t('agents.context.title') }}</strong>
          <span>{{ t('agents.context.usedOf', { used: formatTokens(used), limit: formatTokens(limit) }) }}</span>
        </div>
        <div class="context__bar" aria-hidden="true">
          <span
            v-for="(segment, index) in segments"
            :key="segment.label"
            :style="{
              width: `${(segment.tokens / limit) * 100}%`,
              background: `hsl(${COLORS[index % COLORS.length]})`,
            }"
          />
        </div>
        <ul class="context__list">
          <li v-for="(segment, index) in segments" :key="segment.label">
            <span class="context__dot" :style="{ background: `hsl(${COLORS[index % COLORS.length]})` }" />
            <span class="context__label">{{ segment.label }}</span>
            <span class="context__tokens">{{ formatTokens(segment.tokens) }}</span>
          </li>
          <li>
            <span class="context__dot context__dot--free" />
            <span class="context__label">{{ t('agents.context.free') }}</span>
            <span class="context__tokens">{{ formatTokens(Math.max(limit - used, 0)) }}</span>
          </li>
        </ul>
        <AppButton v-if="compactable" size="sm" :disabled="compacting" @click="emit('compact')">
          {{ compacting ? t('agents.context.compacting') : t('agents.context.compact') }}
        </AppButton>
      </div>
    </template>
  </AppPopover>
</template>

<style scoped>
.context {
  display: inline-flex;
  height: 28px;
  flex: 0 0 auto;
  align-items: center;
  padding: 0 8px;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: hsl(var(--muted));
  font-size: 0.78rem;
  font-variant-numeric: tabular-nums;
  gap: 6px;
}

.context:hover {
  background: hsl(var(--fg) / 8%);
  color: hsl(var(--fg));
}

.context__ring {
  stroke: hsl(var(--fg) / 16%);
}

.context__arc {
  stroke: hsl(var(--accent));
  transition: stroke-dasharray 0.3s ease-out;
}

.context[data-tone='warn'] .context__arc {
  stroke: hsl(var(--warning));
}

.context[data-tone='danger'] .context__arc {
  stroke: hsl(var(--danger));
}

.context[data-tone='danger'] {
  color: color-mix(in srgb, hsl(var(--danger)) 70%, hsl(var(--fg)));
}
</style>

<style>
/* The breakdown is drawn in a portal, outside the component. */
.context__panel {
  display: grid;
  gap: 10px;
}

.context__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.context__head span {
  color: hsl(var(--muted));
  font-size: 0.78rem;
  font-variant-numeric: tabular-nums;
}

.context__bar {
  display: flex;
  overflow: hidden;
  height: 6px;
  border-radius: 999px;
  background: hsl(var(--fg) / 12%);
  gap: 1px;
}

.context__list {
  display: grid;
  padding: 0;
  margin: 0;
  gap: 5px;
  list-style: none;
}

.context__list li {
  display: grid;
  align-items: center;
  gap: 8px;
  grid-template-columns: 8px minmax(0, 1fr) auto;
}

.context__dot {
  width: 8px;
  height: 8px;
  border-radius: 3px;
}

.context__dot--free {
  background: hsl(var(--fg) / 16%);
}

.context__tokens {
  color: hsl(var(--muted));
  font-variant-numeric: tabular-nums;
}
</style>
