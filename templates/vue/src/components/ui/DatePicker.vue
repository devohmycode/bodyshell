<script setup lang="ts">
// A button that shows a date, or a range of dates, and opens a calendar to pick it. A range can come
// with presets above the calendar: the usual ones by their name, such as "last7Days", or the
// application's own. The date is written as the language writes it; picking closes the calendar.
// Days are written "2026-12-04" (shared/dates.ts): `v-model` holds the day, `v-model:range` the range.
import { Calendar } from '@lucide/vue'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/ui/AppButton.vue'
import AppCalendar from '@/components/ui/AppCalendar.vue'
import AppPopover from '@/components/ui/AppPopover.vue'
import {
  type DateRange,
  firstDayOfWeek,
  formatDate,
  formatDateRange,
  type IsoDate,
  presetRange,
  type RangePreset,
  today as realToday,
} from './shared/dates'

/** A range of the application's own, offered with the calendar: "This quarter". */
export interface DatePreset {
  id: string
  label: string
  range: DateRange
}

const props = withDefaults(
  defineProps<{
    /** One day to pick, or a range. */
    mode?: 'single' | 'range'
    /** The ranges offered with the calendar: a usual one by its name, or one of the application's own. */
    presets?: (RangePreset | DatePreset)[]
    /** The first and the last day that can be picked. */
    min?: IsoDate
    max?: IsoDate
    /** Days that cannot be picked. */
    isDisabled?: (date: IsoDate) => boolean
    /** The day marked as today: the real one when left out. */
    today?: IsoDate
    /** Offers to pick nothing again. */
    clearable?: boolean
    disabled?: boolean
  }>(),
  {
    mode: 'single',
    clearable: false,
    disabled: false,
  },
)

/** The day picked, in the single mode. */
const date = defineModel<IsoDate | null>({ default: null })
/** The range picked, in the range mode. */
const range = defineModel<DateRange | null>('range', { default: null })

const { t, locale } = useI18n()
const open = ref(false)
const panel = ref<HTMLElement | null>(null)

const isEmpty = computed(() => (props.mode === 'range' ? range.value === null : date.value === null))
const text = computed(() => {
  if (props.mode === 'range') {
    return range.value === null ? t('controls.datePicker.rangePlaceholder') : formatDateRange(range.value, locale.value)
  }
  return date.value === null ? t('controls.datePicker.placeholder') : formatDate(date.value, locale.value)
})
// A usual range is named by the texts and counted from today.
const offered = computed<DatePreset[]>(() =>
  (props.presets ?? []).map((preset) =>
    typeof preset === 'string'
      ? {
          id: preset,
          label: t(`controls.datePicker.preset.${preset}`),
          range: presetRange(preset, props.today ?? realToday(), firstDayOfWeek(locale.value)),
        }
      : preset,
  ),
)
// What the calendar is given of the limits: only those that are set.
const limits = computed(() => ({
  ...(props.min === undefined ? {} : { min: props.min }),
  ...(props.max === undefined ? {} : { max: props.max }),
  ...(props.isDisabled === undefined ? {} : { isDisabled: props.isDisabled }),
  ...(props.today === undefined ? {} : { today: props.today }),
}))

const isCurrent = (preset: DatePreset) =>
  range.value?.start === preset.range.start && range.value.end === preset.range.end

function setDate(next: IsoDate | null) {
  date.value = next
  open.value = false
}

function setRange(next: DateRange | null) {
  range.value = next
  open.value = false
}

function clear() {
  if (props.mode === 'range') setRange(null)
  else setDate(null)
}

// The focus goes to the day the calendar offers the keyboard, not to the first button of the panel.
function focusDay(event: Event) {
  const day = panel.value?.querySelector<HTMLElement>('tbody [tabindex="0"]')
  if (day === null || day === undefined) return
  event.preventDefault()
  day.focus()
}
</script>

<template>
  <AppPopover v-model:open="open" align="start" @open-auto-focus="focusDay">
    <AppButton class="date-picker" :disabled="disabled">
      <Calendar :size="15" aria-hidden="true" class="date-picker__icon" />
      <span class="date-picker__text" :class="{ 'date-picker__text--empty': isEmpty }">{{ text }}</span>
    </AppButton>
    <template #content>
      <div ref="panel" class="date-picker__panel">
        <div
          v-if="mode === 'range' && offered.length > 0"
          class="date-picker__presets"
          role="group"
          :aria-label="t('controls.datePicker.presets')"
        >
          <AppButton
            v-for="preset in offered"
            :key="preset.id"
            :variant="isCurrent(preset) ? 'outline' : 'ghost'"
            size="sm"
            :aria-pressed="isCurrent(preset)"
            @click="setRange(preset.range)"
          >
            {{ preset.label }}
          </AppButton>
        </div>
        <AppCalendar v-if="mode === 'range'" mode="range" :range="range" v-bind="limits" @update:range="setRange" />
        <AppCalendar v-else :model-value="date" v-bind="limits" @update:model-value="setDate" />
        <AppButton v-if="clearable && !isEmpty" class="date-picker__clear" variant="ghost" size="sm" @click="clear">
          {{ t('controls.datePicker.clear') }}
        </AppButton>
      </div>
    </template>
  </AppPopover>
</template>

<!-- Not scoped: the panel is rendered in a portal. -->
<style>
.btn.btn--outline.date-picker {
  border-color: hsl(var(--field-line));
}

.date-picker__text {
  font-variant-numeric: tabular-nums;
  font-weight: 400;
}

.date-picker__text--empty,
.date-picker__icon {
  color: hsl(var(--muted));
}

.date-picker__panel {
  display: grid;
  justify-items: start;
  gap: 10px;
}

.date-picker__presets {
  display: flex;
  flex-wrap: wrap;
  max-width: 224px;
  gap: 4px;
}

.date-picker__clear {
  justify-self: end;
}
</style>
