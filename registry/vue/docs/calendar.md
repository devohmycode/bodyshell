# Calendar

A month of days to pick one from, or a range with two picks. The names, the first day of the week and the heading follow the language. The arrows move by a day or a week, Home and End go to the ends of the week, Page Up and Page Down change the month, and the year with Shift. Days are written "2026-12-04" (shared/dates.ts): `v-model` holds the day, `v-model:range` the range.

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/calendar`, or `npx create-bodyshell add calendar` in a project made by create-bodyshell
- **Import:** `import AppCalendar from '@/components/ui/bodyshell/AppCalendar.vue'`
- **Brings along:** `button`

## Example

```vue
<!-- A day is written "2026-12-04"; with mode="range", two picks make a range. -->
<AppCalendar v-model="day" />
<AppCalendar v-model:range="period" mode="range" />
```

From [`templates/vue/src/pages/gallery/GalleryFields.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryFields.vue#L194), where it builds and runs; the names it uses without defining them come from that page.

## AppCalendar

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `mode` | `'single' \| 'range'` | `'single'` | One day to pick, or a range that two picks make: the first day, then the last, in either order. |
| `min` | `IsoDate` |  | The first and the last day that can be picked. |
| `max` | `IsoDate` |  |  |
| `isDisabled` | `(date: IsoDate) => boolean` |  | Days that cannot be picked. |
| `today` | `IsoDate` |  | The day marked as today: the real one when left out. |
| `modelValue` (`v-model`) | `IsoDate \| null` | `null` | The day picked, in the single mode. |
| `range` (`v-model:range`) | `DateRange \| null` | `null` | The range picked, in the range mode. |
| `month` (`v-model:month`) | `IsoDate` |  | The month shown, by any of its days; left out, the calendar keeps it itself. |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: IsoDate \| null` |  |
| `update:range` | `value: DateRange \| null` |  |
| `update:month` | `value: IsoDate` |  |

## Texts

It reads the vue-i18n keys `controls.calendar.nextMonth`, `controls.calendar.previousMonth`, `controls.calendar.today`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
