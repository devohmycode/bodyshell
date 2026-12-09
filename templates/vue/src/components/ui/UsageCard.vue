<script setup lang="ts">
// One allowance as a card: its name, the share spent, a trend arrow, and a usage bar under them,
// with a mark for the expected pace and the time left before it comes back.
// After the Quota banner and Cost meter of assistant-ui (MIT), redrawn for a usage panel.
import { Minus, TrendingDown, TrendingUp } from '@lucide/vue'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import UsageBar from './UsageBar.vue'
import './shared/agent.css'

export type UsageTrend = 'up' | 'down' | 'steady'

const props = withDefaults(
  defineProps<{
    /** Which allowance: "Weekly", "Session"… */
    label: string
    value: number
    max?: number
    /** The word after the figure. */
    caption?: string
    /** Which way the spending goes. */
    trend?: UsageTrend
    color?: string
    marker?: number
    reset?: string
  }>(),
  {
    max: 100,
  },
)

const { t, n } = useI18n()
const captionText = computed(() => props.caption ?? t('usage.card.caption'))

const TRENDS = {
  up: { icon: TrendingUp },
  down: { icon: TrendingDown },
  steady: { icon: Minus },
} as const

const percent = computed(() => {
  const share = props.max > 0 ? Math.min(Math.max(props.value / props.max, 0), 1) : 0
  return n(share, 'percent')
})
</script>

<template>
  <div class="usage-card" :style="color ? { '--usage-color': color } : undefined">
    <div class="usage-card__grid">
      <div class="usage-card__text">
        <span class="usage-card__label">{{ label }}</span>
        <span class="usage-card__figure">
          <span class="usage-card__value">{{ percent }}</span>
          <span v-if="captionText" class="usage-card__caption">{{ captionText }}</span>
          <span v-if="trend" class="usage-card__trend" :data-trend="trend" :title="t(`usage.card.trends.${trend}`)">
            <component :is="TRENDS[trend].icon" :size="14" aria-hidden="true" />
            <span class="visually-hidden">{{ t(`usage.card.trends.${trend}`) }}</span>
          </span>
        </span>
      </div>
      <UsageBar
        :value="value"
        :max="max"
        :marker="marker"
        :reset="reset"
        :label="label"
        :value-text="captionText ? `${percent} ${captionText}` : percent"
      />
    </div>
  </div>
</template>

<style scoped>
.usage-card {
  padding: 12px 16px;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius-lg);
  background: hsl(var(--panel) / var(--panel-alpha));
  container-type: inline-size;
}

.usage-card__grid {
  display: grid;
  align-items: center;
  gap: 10px 20px;
  grid-template-columns: minmax(0, 1fr);
}

@container (min-width: 448px) {
  .usage-card__grid {
    grid-template-columns: minmax(0, 208px) minmax(0, 1fr);
  }
}

.usage-card__text {
  display: grid;
  gap: 4px;
}

.usage-card__label {
  font-size: 0.88rem;
  font-weight: 600;
  line-height: 1.25;
}

.usage-card__figure {
  display: flex;
  align-items: baseline;
  gap: 6px;
}

.usage-card__value {
  font-size: 1.5rem;
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  line-height: 1;
}

.usage-card__caption {
  color: hsl(var(--muted));
  font-size: 0.75rem;
}

.usage-card__trend {
  display: inline-flex;
  align-self: center;
  color: hsl(var(--muted));
}
</style>
