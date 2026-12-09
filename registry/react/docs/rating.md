# Rating

A row of stars to rate with, five by default, by pointer or arrow keys; the stars up to the one pointed at light up. Choosing the current rating again clears it (with `clearable`). After the RatingControl of the Bodyshell Vue template, on Base UI.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/rating`, or `npx create-bodyshell add rating` in a project made by create-bodyshell
- **Import:** `import { Rating } from "@/components/ui/bodyshell/rating"`

## Example

```tsx
<div className="grid gap-1.5">
  <Caption>{texts.rating(rating, 5)}</Caption>
  <Rating label={texts.ratingLabel} value={rating} onValueChange={setRating} clearable labels={t.ui.rating} />
</div>
```

From [`templates/react/src/pages/gallery/ControlsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/ControlsMore.tsx#L203), where it builds and runs; the names it uses without defining them come from that page.

## Rating

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | required |  |
| `value` | `number` | required | The rating, from 1 to `max`; 0 when none is given. |
| `onValueChange` | `(value: number) => void` | required |  |
| `max` | `number` | `5` | How many stars there are. |
| `clearable` | `boolean` | `false` | Choosing the current rating again clears it. |
| `disabled` | `boolean` | `false` |  |
| `labels` | `RatingLabels` | required |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### RatingLabels

| Field | Type | Description |
| --- | --- | --- |
| `value` | `(step: number, max: number) => string` | Names each star: its value and the most there is. |

## Texts

Its `labels` property takes `value`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
