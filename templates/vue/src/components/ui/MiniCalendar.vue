<script setup lang="ts">
// A strip of a few days to pick one from, a week by default, under the name of their month, with
// arrows that move on by as many days. The left and right arrow keys pick the day before and the day
// after, Home and End the ends of the strip. Days are written "2026-12-04" (shared/dates.ts).
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import { computed, nextTick, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/ui/AppButton.vue'
import {
  addDays,
  clampDate,
  daysBetween,
  firstDayOfWeek,
  formatDate,
  type IsoDate,
  monthLabel,
  startOfWeek,
  today as realToday,
} from './shared/dates'

const props = withDefaults(
  defineProps<{
    /** How many days show: with seven, the strip is a week of the language. */
    days?: number
    /** The first and the last day that can be picked. */
    min?: IsoDate
    max?: IsoDate
    /** The day marked as today: the real one when left out. */
    today?: IsoDate
  }>(),
  {
    days: 7,
  },
)

/** The day picked. */
const date = defineModel<IsoDate | null>({ default: null })

const { t, locale } = useI18n()
const strip = ref<HTMLElement | null>(null)
const todayDay = computed(() => props.today ?? realToday())
const count = computed(() => Math.max(1, props.days))

/** The strip that holds a day: its week when the strip is seven days long, else the days from it. */
function stripOf(day: IsoDate): IsoDate {
  return props.days === 7 ? startOfWeek(day, firstDayOfWeek(locale.value)) : day
}

const first = ref(stripOf(date.value ?? todayDay.value))
const shown = computed(() => Array.from({ length: count.value }, (_, at) => addDays(first.value, at)))
const last = computed(() => shown.value[shown.value.length - 1] ?? first.value)
const tabbable = computed(() => {
  if (date.value !== null && shown.value.includes(date.value)) return date.value
  return shown.value.includes(todayDay.value) ? todayDay.value : first.value
})

// A day picked outside the strip brings its own strip, before the next draw: the keyboard's focus follows it.
watch(
  date,
  (now) => {
    if (now === null) return
    const offset = daysBetween(first.value, now)
    if (offset < 0 || offset >= count.value) first.value = stripOf(now)
  },
  { flush: 'sync' },
)

function allowed(day: IsoDate): boolean {
  return (props.min === undefined || day >= props.min) && (props.max === undefined || day <= props.max)
}

function pick(day: IsoDate) {
  if (allowed(day)) date.value = day
}

async function onKeyDown(event: KeyboardEvent, day: IsoDate) {
  const next =
    event.key === 'ArrowLeft' || event.key === 'ArrowUp'
      ? addDays(day, -1)
      : event.key === 'ArrowRight' || event.key === 'ArrowDown'
        ? addDays(day, 1)
        : event.key === 'Home'
          ? first.value
          : event.key === 'End'
            ? last.value
            : undefined
  if (next === undefined) return
  event.preventDefault()
  const target = clampDate(next, props.min, props.max)
  date.value = target
  // The day the keyboard picked takes the focus once it is drawn.
  await nextTick()
  strip.value?.querySelector<HTMLElement>(`[data-day="${target}"]`)?.focus()
}

function labelOf(day: IsoDate): string {
  const full = formatDate(day, locale.value, { dateStyle: 'full' })
  return day === todayDay.value ? t('controls.calendar.today', { date: full }) : full
}
</script>

<template>
  <div class="mini-calendar">
    <span class="mini-calendar__month" aria-live="polite">
      {{ monthLabel(shown[Math.floor(shown.length / 2)] ?? first, locale) }}
    </span>
    <div class="mini-calendar__row">
      <AppButton
        variant="ghost"
        size="icon"
        :aria-label="t('controls.miniCalendar.previous')"
        :disabled="min !== undefined && first <= min"
        @click="first = addDays(first, -count)"
      >
        <ChevronLeft :size="16" />
      </AppButton>
      <div ref="strip" class="mini-calendar__days" role="radiogroup" :aria-label="t('controls.miniCalendar.label')">
        <button
          v-for="day in shown"
          :key="day"
          type="button"
          class="mini-calendar__day"
          :class="{ 'mini-calendar__day--today': day === todayDay }"
          role="radio"
          :data-day="day"
          :aria-checked="day === date"
          :aria-label="labelOf(day)"
          :aria-disabled="allowed(day) ? undefined : true"
          :tabindex="day === tabbable ? 0 : -1"
          @click="pick(day)"
          @keydown="onKeyDown($event, day)"
        >
          <span class="mini-calendar__weekday">{{ formatDate(day, locale, { weekday: 'short' }) }}</span>
          <span class="mini-calendar__number">{{ Number(day.slice(8)) }}</span>
        </button>
      </div>
      <AppButton
        variant="ghost"
        size="icon"
        :aria-label="t('controls.miniCalendar.next')"
        :disabled="max !== undefined && last >= max"
        @click="first = addDays(first, count)"
      >
        <ChevronRight :size="16" />
      </AppButton>
    </div>
  </div>
</template>

<style scoped>
.mini-calendar {
  display: inline-grid;
  gap: 6px;
}

.mini-calendar__month {
  padding: 0 38px;
  color: hsl(var(--muted));
  font-size: 0.76rem;
  font-weight: 500;
}

.mini-calendar__row,
.mini-calendar__days {
  display: flex;
  align-items: center;
  gap: 4px;
}

.mini-calendar__day {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 40px;
  padding: 6px 0;
  border: 1px solid transparent;
  border-radius: var(--radius);
  background: transparent;
  color: hsl(var(--fg));
  cursor: pointer;
  gap: 3px;
  outline: none;
  transition: background 0.12s ease-out;
}

.mini-calendar__day:hover {
  background: hsl(var(--fg) / 8%);
}

.mini-calendar__day:focus-visible {
  box-shadow: 0 0 0 3px hsl(var(--accent) / 35%);
}

.mini-calendar__day--today {
  border-color: hsl(var(--line));
}

.mini-calendar__day[aria-checked='true'],
.mini-calendar__day[aria-checked='true']:hover {
  background: hsl(var(--accent));
  color: hsl(var(--accent-fg));
}

.mini-calendar__day[aria-disabled='true'],
.mini-calendar__day[aria-disabled='true']:hover {
  background: transparent;
  cursor: not-allowed;
  opacity: 0.4;
}

.mini-calendar__weekday {
  font-size: 0.65rem;
  line-height: 1;
  opacity: 0.7;
  text-transform: uppercase;
}

.mini-calendar__number {
  font-size: 0.88rem;
  font-variant-numeric: tabular-nums;
  font-weight: 500;
  line-height: 1;
}
</style>
