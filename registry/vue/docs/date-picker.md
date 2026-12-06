# Date picker

A button that shows a date, or a range of dates, and opens a calendar to pick it. A range can come with presets above the calendar: the usual ones by their name, such as "last7Days", or the application's own. The date is written as the language writes it; picking closes the calendar. Days are written "2026-12-04" (shared/dates.ts): `v-model` holds the day, `v-model:range` the range.

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/date-picker`, or `npx create-bodyshell add date-picker` in a project made by create-bodyshell
- **Import:** `import DatePicker from '@/components/ui/bodyshell/DatePicker.vue'`
- **Brings along:** `button`, `calendar`, `popover`

## Example

```vue
<!-- A usual range is offered by its name; the picker names it and counts its days. -->
<DatePicker v-model="due" clearable />
<DatePicker
  v-model:range="stay"
  mode="range"
  :presets="['today', 'last7Days', 'last30Days', 'thisMonth', 'lastMonth']"
  clearable
/>
```

From [`templates/vue/src/pages/gallery/GalleryFields.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryFields.vue#L193), where it builds and runs; the names it uses without defining them come from that page.

## DatePicker

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `mode` | `'single' \| 'range'` | `'single'` | One day to pick, or a range. |
| `presets` | `(RangePreset \| DatePreset)[]` |  | The ranges offered with the calendar: a usual one by its name, or one of the application's own. |
| `min` | `IsoDate` |  | The first and the last day that can be picked. |
| `max` | `IsoDate` |  |  |
| `isDisabled` | `(date: IsoDate) => boolean` |  | Days that cannot be picked. |
| `today` | `IsoDate` |  | The day marked as today: the real one when left out. |
| `clearable` | `boolean` | `false` | Offers to pick nothing again. |
| `disabled` | `boolean` | `false` |  |
| `modelValue` (`v-model`) | `IsoDate \| null` | `null` | The day picked, in the single mode. |
| `range` (`v-model:range`) | `DateRange \| null` | `null` | The range picked, in the range mode. |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: IsoDate \| null` |  |
| `update:range` | `value: DateRange \| null` |  |

## Types

The same file exports them.

### DatePreset

A range of the application's own, offered with the calendar: "This quarter".

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` |  |
| `label` | `string` |  |
| `range` | `DateRange` |  |

## Texts

It reads the vue-i18n keys `controls.datePicker.clear`, `controls.datePicker.placeholder`, `controls.datePicker.preset.…`, `controls.datePicker.presets`, `controls.datePicker.rangePlaceholder`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
