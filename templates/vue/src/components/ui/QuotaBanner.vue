<script setup lang="ts">
// What is left of an allowance: the count, a bar, when it comes back and a button to get more (with
// `action`). The count and the bar turn amber near the limit and red once nothing is left.
// After the Quota banner of assistant-ui (MIT).
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from './AppButton.vue'
import './shared/agent.css'

const props = withDefaults(
  defineProps<{
    used: number
    limit: number
    /** What is counted, in the singular: "message", "request". */
    unit?: string
    /** The same, in the plural: "messages", "requests". */
    units?: string
    /** The time before the allowance comes back, written out: "3h 12m". */
    resetsIn?: string
    /** Share of the limit from which the banner warns. */
    warnAt?: number
    /** The button's text; without it, no button. */
    action?: string
  }>(),
  {
    warnAt: 0.9,
  },
)

const { t } = useI18n()

const emit = defineEmits<{
  action: []
}>()

const left = computed(() => Math.max(props.limit - props.used, 0))
const share = computed(() => (props.limit > 0 ? Math.min(Math.max(props.used / props.limit, 0), 1) : 0))
const tone = computed(() => {
  if (props.limit > 0 && left.value === 0) return 'spent'
  return share.value >= props.warnAt ? 'tight' : 'calm'
})
const unit = computed(() => props.unit ?? t('usage.quota.unit'))
const units = computed(() => props.units ?? t('usage.quota.units'))
const leftText = computed(() =>
  t('usage.quota.left', { count: left.value, unit: unit.value, units: units.value }, left.value),
)
const usedText = computed(() => t('usage.quota.used', { used: props.used, limit: props.limit }))
const meterLabel = computed(() => {
  const text = t('usage.quota.meter', { units: units.value })
  return text.charAt(0).toUpperCase() + text.slice(1)
})
</script>

<template>
  <div class="quota" :data-tone="tone">
    <div class="quota__row">
      <span class="quota__left">{{ leftText }}</span>
      <span v-if="resetsIn" class="quota__note">{{ t('usage.quota.backIn', { time: resetsIn }) }}</span>
    </div>
    <div
      class="quota__track"
      role="meter"
      :aria-label="meterLabel"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-valuenow="Math.round(share * 100)"
      :aria-valuetext="usedText"
    >
      <div class="quota__fill" :style="{ width: `${share * 100}%` }" />
    </div>
    <div class="quota__row quota__row--center">
      <span class="quota__note">{{ usedText }}</span>
      <AppButton v-if="action" size="sm" :variant="tone === 'calm' ? 'outline' : 'primary'" @click="emit('action')">
        {{ action }}
      </AppButton>
    </div>
  </div>
</template>

<style scoped>
.quota {
  display: grid;
  padding: 12px 14px;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius-lg);
  background: hsl(var(--panel) / var(--panel-alpha));
  font-size: 0.88rem;
  gap: 8px;
}

.quota__row {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 2px 12px;
}

.quota__row--center {
  align-items: center;
  gap: 8px;
}

.quota__left {
  font-weight: 500;
}

.quota[data-tone='tight'] .quota__left {
  color: color-mix(in srgb, hsl(var(--warning)) 65%, hsl(var(--fg)));
}

.quota[data-tone='spent'] .quota__left {
  color: color-mix(in srgb, hsl(var(--danger)) 70%, hsl(var(--fg)));
}

.quota__note {
  color: hsl(var(--muted));
  font-size: 0.76rem;
  font-variant-numeric: tabular-nums;
}

.quota__track {
  overflow: hidden;
  height: 6px;
  border-radius: 999px;
  background: hsl(var(--fg) / 12%);
}

.quota__fill {
  height: 100%;
  border-radius: inherit;
  background: hsl(var(--accent));
  transition: width 0.3s ease-out;
}

.quota[data-tone='tight'] .quota__fill {
  background: hsl(var(--warning));
}

.quota[data-tone='spent'] .quota__fill {
  background: hsl(var(--danger));
}

@media (prefers-reduced-motion: reduce) {
  .quota__fill {
    transition: none;
  }
}
</style>
