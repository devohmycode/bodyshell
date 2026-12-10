<script setup lang="ts">
// How much of an allowance is spent: a bar whose spent part is solid and whose remainder is hatched,
// with a mark for the expected pace and a tag for the time left before the allowance comes back.
// After the Quota banner and Cost meter of assistant-ui (MIT), redrawn for a usage panel.
import { RotateCw } from '@lucide/vue'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import './shared/agent.css'

const props = withDefaults(
  defineProps<{
    /** What is spent, from 0 to `max`. */
    value: number
    max?: number
    /** Any CSS colour; by default the group's, or the accent. */
    color?: string
    /** Where the spending would stand at an even pace, from 0 to `max`. */
    marker?: number
    /** The time left before the allowance comes back, written out: "5d 7h". */
    reset?: string
    /** What the bar measures. */
    label: string
    /** The value as a sentence, when the bare figure does not say enough. */
    valueText?: string
  }>(),
  {
    max: 100,
  },
)

const { t, n } = useI18n()

const share = (value: number) => (props.max > 0 ? Math.min(Math.max(value / props.max, 0), 1) : 0)
const spent = computed(() => share(props.value))
const pace = computed(() => (props.marker === undefined ? undefined : share(props.marker)))
</script>

<template>
  <!-- The colour comes from `--usage-color`, which a group sets for all its bars. -->
  <div class="usage-bar" :style="color ? { '--usage-color': color } : undefined">
    <div
      class="usage-bar__track"
      role="meter"
      :aria-label="label"
      aria-valuemin="0"
      :aria-valuemax="max"
      :aria-valuenow="Math.min(Math.max(value, 0), max)"
      :aria-valuetext="valueText"
    >
      <span
        class="usage-bar__fill"
        :class="{ 'usage-bar__fill--some': spent > 0 }"
        :style="{ width: `${spent * 100}%` }"
      />
    </div>
    <span v-if="pace !== undefined" class="usage-bar__marker" :style="{ left: `${pace * 100}%` }">
      <span class="visually-hidden">{{ t('usage.bar.pace', { percent: n(pace, 'percent') }) }}</span>
    </span>
    <span v-if="reset" class="usage-bar__reset">
      <RotateCw :size="12" aria-hidden="true" />
      <span aria-hidden="true">{{ reset }}</span>
      <span class="visually-hidden">{{ t('usage.bar.resets', { time: reset }) }}</span>
    </span>
  </div>
</template>

<style scoped>
.usage-bar {
  --usage-paint: var(--usage-color, hsl(var(--accent)));

  position: relative;
  overflow: hidden;
  min-width: 96px;
  height: 28px;
  border-radius: var(--radius-sm);
}

/* What is left is hatched in the bar's colour. */
.usage-bar__track {
  position: absolute;
  background:
    repeating-linear-gradient(
      135deg,
      color-mix(in srgb, var(--usage-paint) 42%, transparent) 0 1.5px,
      transparent 1.5px 7px
    ),
    color-mix(in srgb, var(--usage-paint) 16%, transparent);
  inset: 0;
}

/* Over the panel's colour, so that a translucent colour hides the hatching too. */
.usage-bar__fill {
  position: absolute;
  border-radius: var(--radius-sm);
  background: linear-gradient(var(--usage-paint), var(--usage-paint)), hsl(var(--panel));
  inset: 0 auto 0 0;
  transition: width 0.5s ease-out;
}

.usage-bar__fill--some {
  min-width: 6px;
}

.usage-bar__marker {
  position: absolute;
  width: 2px;
  border-radius: 999px;
  background: hsl(var(--fg));
  inset: 2px auto;
  transform: translateX(-50%);
}

.usage-bar__reset {
  position: absolute;
  top: 50%;
  right: 4px;
  display: flex;
  align-items: center;
  padding: 4px 6px;
  border-radius: 4px;
  background: hsl(var(--bg-deep) / 85%);
  color: hsl(var(--fg));
  font-size: 0.7rem;
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  gap: 4px;
  line-height: 1;
  transform: translateY(-50%);
}

@media (prefers-reduced-motion: reduce) {
  .usage-bar__fill {
    transition: none;
  }
}
</style>
