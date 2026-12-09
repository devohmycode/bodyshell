<script setup lang="ts">
// A month of days to pick one from, or a range with two picks. The names, the first day of the week
// and the heading follow the language. The arrows move by a day or a week, Home and End go to the
// ends of the week, Page Up and Page Down change the month, and the year with Shift. Days are written
// "2026-12-04" (shared/dates.ts): `v-model` holds the day, `v-model:range` the range.
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import { computed, nextTick, ref, useId, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/ui/AppButton.vue'
import {
  addMonths,
  clampDate,
  type DateRange,
  dayMoveOf,
  endOfMonth,
  firstDayOfWeek,
  formatDate,
  inRange,
  type IsoDate,
  monthGrid,
  monthLabel,
  moveDay,
  orderedRange,
  sameMonth,
  startOfMonth,
  today as realToday,
  weekdayNames,
} from './shared/dates'

const props = withDefaults(
  defineProps<{
    /** One day to pick, or a range that two picks make: the first day, then the last, in either order. */
    mode?: 'single' | 'range'
    /** The first and the last day that can be picked. */
    min?: IsoDate
    max?: IsoDate
    /** Days that cannot be picked. */
    isDisabled?: (date: IsoDate) => boolean
    /** The day marked as today: the real one when left out. */
    today?: IsoDate
  }>(),
  {
    mode: 'single',
  },
)

/** The day picked, in the single mode. */
const date = defineModel<IsoDate | null>({ default: null })
/** The range picked, in the range mode. */
const range = defineModel<DateRange | null>('range', { default: null })
/** The month shown, by any of its days; left out, the calendar keeps it itself. */
const shown = defineModel<IsoDate>('month')

const { t, locale } = useI18n()
const heading = useId()
const grid = ref<HTMLTableElement | null>(null)
/** The day the keyboard is on. */
const focused = ref<IsoDate | null>(null)
/** The first pick of a range, until the second. */
const anchor = ref<IsoDate | null>(null)
const hovered = ref<IsoDate | null>(null)

const todayDay = computed(() => props.today ?? realToday())
const picked = computed<DateRange | null>(() => {
  if (props.mode === 'range') return range.value
  return date.value === null ? null : { start: date.value, end: date.value }
})
const first = startOfMonth(picked.value?.start ?? todayDay.value)
const month = computed(() => startOfMonth(shown.value ?? first))
const firstDay = computed(() => firstDayOfWeek(locale.value))
const weeks = computed(() => monthGrid(month.value, firstDay.value))
const short = computed(() => weekdayNames(locale.value, firstDay.value, 'short'))
const long = computed(() => weekdayNames(locale.value, firstDay.value, 'long'))
// While a range is being picked, it runs from the first pick to the day under the pointer or the keyboard.
const shownRange = computed(() =>
  anchor.value === null ? picked.value : orderedRange(anchor.value, hovered.value ?? focused.value ?? anchor.value),
)
// One day takes the Tab key: the one the keyboard was on, else the picked one, today, or the first of the month.
const tabbable = computed(() => {
  const start = picked.value?.start ?? null
  for (const day of [focused.value, start, todayDay.value]) {
    if (day !== null && sameMonth(day, month.value)) return day
  }
  return month.value
})

function allowed(day: IsoDate): boolean {
  return (
    (props.min === undefined || day >= props.min) &&
    (props.max === undefined || day <= props.max) &&
    props.isDisabled?.(day) !== true
  )
}

function show(next: IsoDate) {
  shown.value = startOfMonth(next)
}

// A value set from outside comes into view.
watch(picked, (now) => {
  if (now !== null && !sameMonth(now.start, month.value) && !sameMonth(now.end, month.value)) show(now.start)
})

function pick(day: IsoDate) {
  if (!allowed(day)) return
  focused.value = day
  if (!sameMonth(day, month.value)) show(day)
  if (props.mode !== 'range') {
    date.value = day
  } else if (anchor.value === null) {
    anchor.value = day
  } else {
    const next = orderedRange(anchor.value, day)
    anchor.value = null
    range.value = next
  }
}

async function onKeyDown(event: KeyboardEvent, day: IsoDate) {
  const move = dayMoveOf(event.key, event.shiftKey)
  if (move === undefined) return
  event.preventDefault()
  const next = clampDate(moveDay(day, move, firstDay.value), props.min, props.max)
  focused.value = next
  if (!sameMonth(next, month.value)) show(next)
  // The keyboard's day takes the focus once its month is drawn.
  await nextTick()
  grid.value?.querySelector<HTMLElement>(`[data-day="${next}"]`)?.focus()
}

/** How a day shows: an end of the range, inside it, or neither. */
function placeOf(day: IsoDate) {
  const shownNow = shownRange.value
  const isFirst = shownNow !== null && day === shownNow.start
  const isLast = shownNow !== null && day === shownNow.end
  return { isFirst, isLast, between: shownNow !== null && !isFirst && !isLast && inRange(day, shownNow) }
}

function labelOf(day: IsoDate): string {
  const full = formatDate(day, locale.value, { dateStyle: 'full' })
  return day === todayDay.value ? t('controls.calendar.today', { date: full }) : full
}
</script>

<template>
  <div class="calendar">
    <div class="calendar__head">
      <AppButton
        variant="ghost"
        size="icon"
        :aria-label="t('controls.calendar.previousMonth')"
        :disabled="min !== undefined && endOfMonth(addMonths(month, -1)) < min"
        @click="show(addMonths(month, -1))"
      >
        <ChevronLeft :size="16" />
      </AppButton>
      <span :id="heading" class="calendar__month" aria-live="polite">{{ monthLabel(month, locale) }}</span>
      <AppButton
        variant="ghost"
        size="icon"
        :aria-label="t('controls.calendar.nextMonth')"
        :disabled="max !== undefined && addMonths(month, 1) > max"
        @click="show(addMonths(month, 1))"
      >
        <ChevronRight :size="16" />
      </AppButton>
    </div>
    <table
      ref="grid"
      class="calendar__grid"
      role="grid"
      :aria-labelledby="heading"
      :aria-multiselectable="mode === 'range' || undefined"
    >
      <thead>
        <tr>
          <th v-for="(name, at) in short" :key="name" scope="col" :abbr="long[at]">{{ name }}</th>
        </tr>
      </thead>
      <tbody @mouseleave="hovered = null">
        <tr v-for="week in weeks" :key="week[0]">
          <td
            v-for="day in week"
            :key="day"
            role="gridcell"
            :aria-selected="placeOf(day).isFirst || placeOf(day).isLast || placeOf(day).between"
          >
            <button
              type="button"
              class="calendar__day"
              :class="{
                'calendar__day--outside': !sameMonth(day, month),
                'calendar__day--today': day === todayDay && !placeOf(day).isFirst && !placeOf(day).isLast,
                'calendar__day--picked': placeOf(day).isFirst || placeOf(day).isLast,
                'calendar__day--between': placeOf(day).between,
                'calendar__day--first': placeOf(day).isFirst && !placeOf(day).isLast,
                'calendar__day--last': placeOf(day).isLast && !placeOf(day).isFirst,
              }"
              :data-day="day"
              :tabindex="day === tabbable ? 0 : -1"
              :aria-label="labelOf(day)"
              :aria-current="day === todayDay ? 'date' : undefined"
              :aria-disabled="allowed(day) ? undefined : true"
              @click="pick(day)"
              @keydown="onKeyDown($event, day)"
              @focus="focused = day"
              @mouseenter="hovered = day"
            >
              {{ Number(day.slice(8)) }}
            </button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.calendar {
  display: inline-grid;
  gap: 8px;
}

.calendar__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.calendar__month {
  font-size: 0.88rem;
  font-weight: 500;
}

.calendar__grid {
  border-collapse: collapse;
}

.calendar__grid th {
  width: 32px;
  height: 28px;
  color: hsl(var(--muted));
  font-size: 0.72rem;
  font-weight: 400;
}

.calendar__grid td {
  padding: 1px 0;
  text-align: center;
}

.calendar__day {
  width: 32px;
  height: 32px;
  padding: 0;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: hsl(var(--fg));
  cursor: pointer;
  font-size: 0.85rem;
  font-variant-numeric: tabular-nums;
  outline: none;
  transition: background 0.12s ease-out;
}

.calendar__day:hover {
  background: hsl(var(--fg) / 8%);
}

.calendar__day:focus-visible {
  box-shadow: 0 0 0 3px hsl(var(--accent) / 35%);
}

.calendar__day--outside {
  color: hsl(var(--muted) / 60%);
}

.calendar__day--today {
  color: hsl(var(--accent));
  font-weight: 600;
}

.calendar__day--between {
  border-radius: 0;
  background: hsl(var(--accent) / 18%);
  color: hsl(var(--fg));
}

.calendar__day--picked,
.calendar__day--picked:hover {
  background: hsl(var(--accent));
  color: hsl(var(--accent-fg));
}

.calendar__day--first {
  border-top-right-radius: 0;
  border-bottom-right-radius: 0;
}

.calendar__day--last {
  border-top-left-radius: 0;
  border-bottom-left-radius: 0;
}

.calendar__day[aria-disabled='true'],
.calendar__day[aria-disabled='true']:hover {
  background: transparent;
  color: hsl(var(--muted) / 45%);
  cursor: not-allowed;
  text-decoration: line-through;
}
</style>
