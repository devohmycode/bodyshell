# Mini calendar

A strip of a few days to pick one from, a week by default, under the name of their month, with arrows that move on by as many days. The left and right arrow keys pick the day before and the day after, Home and End the ends of the strip. Days are written "2026-12-04" (lib/dates.ts).

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/mini-calendar`, or `npx create-bodyshell add mini-calendar` in a project made by create-bodyshell
- **Import:** `import { MiniCalendar } from "@/components/ui/bodyshell/mini-calendar"`
- **Brings along:** `button`

## Example

```tsx
<MiniCalendar value={day} onValueChange={setDay} locale={language} labels={t.ui.miniCalendar} />
```

From [`templates/react/src/pages/gallery/ControlsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/ControlsMore.tsx#L1034), where it builds and runs; the names it uses without defining them come from that page.

## MiniCalendar

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `IsoDate \| null` | required |  |
| `onValueChange` | `(date: IsoDate) => void` | required |  |
| `days` | `number` | `7` | How many days show: with seven, the strip is a week of the language. |
| `min` | `IsoDate` |  | The first and the last day that can be picked. |
| `max` | `IsoDate` |  |  |
| `locale` | `string` |  | The language of the names and of the week's first day: the browser's when left out. |
| `today` | `IsoDate` |  | The day marked as today: the real one when left out. |
| `labels` | `MiniCalendarLabels` | required |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### MiniCalendarLabels

| Field | Type | Description |
| --- | --- | --- |
| `label` | `string` | Names the strip: "Day". |
| `previous` | `string` | The arrows: "Previous days", "Next days". |
| `next` | `string` |  |
| `today` | `(date: string) => string` | Says that a day is today, after its date: "Friday, December 4, 2026, today". |

## Texts

Its `labels` property takes `label`, `previous`, `next`, `today`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
