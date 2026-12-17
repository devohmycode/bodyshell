# Calendar

A month of days to pick one from, or a range with two picks. The names, the first day of the week and the heading follow the language. The arrows move by a day or a week, Home and End go to the ends of the week, Page Up and Page Down change the month, and the year with Shift. Days are written "2026-12-04" (lib/dates.ts).

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/calendar`, or `npx create-bodyshell add calendar` in a project made by create-bodyshell
- **Import:** `import { Calendar } from "@/components/ui/bodyshell/calendar"`
- **Brings along:** `button`

## Example

```tsx
{/* A day is written "2026-12-04"; with mode="range", two picks make a range. */}
<Calendar value={day} onValueChange={setDay} locale={language} labels={t.ui.calendar} />
<Calendar mode="range" value={period} onValueChange={setPeriod} locale={language} labels={t.ui.calendar} />
```

From [`templates/react/src/pages/gallery/ControlsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/ControlsMore.tsx#L1006), where it builds and runs; the names it uses without defining them come from that page.

## Calendar

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `month` | `IsoDate` |  | The month shown, by any of its days; left out, the calendar keeps it itself. |
| `onMonthChange` | `(month: IsoDate) => void` |  |  |
| `min` | `IsoDate` |  | The first and the last day that can be picked. |
| `max` | `IsoDate` |  |  |
| `isDisabled` | `(date: IsoDate) => boolean` |  | Days that cannot be picked. |
| `locale` | `string` |  | The language of the names and of the week's first day: the browser's when left out. |
| `today` | `IsoDate` |  | The day marked as today: the real one when left out. |
| `labels` | `CalendarLabels` | required |  |
| `className` | `string` |  |  |
| `mode` | `"single" \| "range"` |  | Two picks make a range: the first day, then the last, in either order. |
| `value` | `IsoDate \| null \| DateRange \| null` | required |  |
| `onValueChange` | `(date: IsoDate) => void \| (range: DateRange) => void` | required |  |

## Types

The same file exports them.

### CalendarLabels

| Field | Type | Description |
| --- | --- | --- |
| `previousMonth` | `string` |  |
| `nextMonth` | `string` |  |
| `today` | `(date: string) => string` | Says that a day is today, after its date: "Friday, December 4, 2026, today". |

### CalendarProps

| Field | Type | Description |
| --- | --- | --- |
| `month?` | `IsoDate` | The month shown, by any of its days; left out, the calendar keeps it itself. |
| `onMonthChange?` | `(month: IsoDate) => void` |  |
| `min?` | `IsoDate` | The first and the last day that can be picked. |
| `max?` | `IsoDate` |  |
| `isDisabled?` | `(date: IsoDate) => boolean` | Days that cannot be picked. |
| `locale?` | `string` | The language of the names and of the week's first day: the browser's when left out. |
| `today?` | `IsoDate` | The day marked as today: the real one when left out. |
| `labels` | `CalendarLabels` |  |
| `className?` | `string` |  |
| `mode?` | `"single" \| "range"` | Two picks make a range: the first day, then the last, in either order. |
| `value` | `IsoDate \| null \| DateRange \| null` |  |
| `onValueChange` | `(date: IsoDate) => void \| (range: DateRange) => void` |  |

## Texts

Its `labels` property takes `previousMonth`, `nextMonth`, `today`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
