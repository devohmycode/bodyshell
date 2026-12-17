# Date picker

A button that shows a date, or a range of dates, and opens a calendar to pick it. A range can come with presets beside the calendar: the usual ones by their name, such as "last7Days", or the application's own. The date is written as the language writes it; picking closes the calendar. Days are written "2026-12-04" (lib/dates.ts).

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/date-picker`, or `npx create-bodyshell add date-picker` in a project made by create-bodyshell
- **Import:** `import { DatePicker } from "@/components/ui/bodyshell/date-picker"`
- **Brings along:** `button`, `calendar`, `popover`

## Example

```tsx
<DatePicker value={due} onValueChange={setDue} clearable locale={language} labels={t.ui.datePicker} />
<DatePicker
  mode="range"
  value={stay}
  onValueChange={setStay}
  presets={PRESETS}
  clearable
  locale={language}
  labels={t.ui.datePicker}
/>
```

From [`templates/react/src/pages/gallery/ControlsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/ControlsMore.tsx#L1013), where it builds and runs; the names it uses without defining them come from that page.

## DatePicker

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `min` | `IsoDate` |  | The first and the last day that can be picked. |
| `max` | `IsoDate` |  |  |
| `isDisabled` | `(date: IsoDate) => boolean` |  | Days that cannot be picked. |
| `locale` | `string` |  | The language the date is written in: the browser's when left out. |
| `today` | `IsoDate` |  | The day marked as today: the real one when left out. |
| `clearable` | `boolean` |  | Offers to pick nothing again. |
| `disabled` | `boolean` |  |  |
| `labels` | `DatePickerLabels` | required |  |
| `className` | `string` |  |  |
| `mode` | `"single" \| "range"` |  |  |
| `value` | `IsoDate \| null \| DateRange \| null` | required |  |
| `onValueChange` | `(date: IsoDate \| null) => void \| (range: DateRange \| null) => void` | required |  |
| `presets` | `ReadonlyArray<RangePreset \| DatePreset>` |  | The ranges offered beside the calendar: a usual one by its name, or one of the application's own. |

## Types

The same file exports them.

### DatePickerLabels

| Field | Type | Description |
| --- | --- | --- |
| `placeholder` | `string` | What the button says while no day is picked: "Pick a date". |
| `rangePlaceholder` | `string` | The same for a range: "Pick a period". |
| `clear` | `string` |  |
| `presets` | `string` | Names the list of presets. |
| `preset` | `Readonly<Record<RangePreset, string>>` | The names of the usual ranges: "Last 7 days". |

### DatePreset

A range of the application's own, offered beside the calendar: "This quarter".

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` |  |
| `label` | `string` |  |
| `range` | `DateRange` |  |

### DatePickerProps

| Field | Type | Description |
| --- | --- | --- |
| `min?` | `IsoDate` | The first and the last day that can be picked. |
| `max?` | `IsoDate` |  |
| `isDisabled?` | `(date: IsoDate) => boolean` | Days that cannot be picked. |
| `locale?` | `string` | The language the date is written in: the browser's when left out. |
| `today?` | `IsoDate` | The day marked as today: the real one when left out. |
| `clearable?` | `boolean` | Offers to pick nothing again. |
| `disabled?` | `boolean` |  |
| `labels` | `DatePickerLabels` |  |
| `className?` | `string` |  |
| `mode?` | `"single" \| "range"` |  |
| `value` | `IsoDate \| null \| DateRange \| null` |  |
| `onValueChange` | `(date: IsoDate \| null) => void \| (range: DateRange \| null) => void` |  |
| `presets?` | `ReadonlyArray<RangePreset \| DatePreset>` | The ranges offered beside the calendar: a usual one by its name, or one of the application's own. |

## Texts

Its `labels` property takes `placeholder`, `rangePlaceholder`, `clear`, `presets`, `preset`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
