# Number field

A number field with its label: minus and plus buttons around the figure, bounds and a step, a number format (percent, currency…) and a hint under it. After the NumberField of the Bodyshell Vue template, on Base UI.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/number-field`, or `npx create-bodyshell add number-field` in a project made by create-bodyshell
- **Import:** `import { NumberField } from "@/components/ui/bodyshell/number-field"`

## Example

```tsx
<Row>
  <NumberField
    label={texts.quantity}
    value={quantity}
    onValueChange={setQuantity}
    min={0}
    max={99}
    labels={t.ui.number}
  />
  <NumberField
    label={texts.share}
    value={share}
    onValueChange={setShare}
    min={0}
    max={1}
    step={0.05}
    format={{ style: "percent" }}
    hint={texts.shareHint}
    labels={t.ui.number}
  />
</Row>
```

From [`templates/react/src/pages/gallery/ControlsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/ControlsMore.tsx#L133), where it builds and runs; the names it uses without defining them come from that page.

## NumberField

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | required |  |
| `value` | `number \| null` | required |  |
| `onValueChange` | `(value: number \| null) => void` | required |  |
| `min` | `number` |  |  |
| `max` | `number` |  |  |
| `step` | `number` |  |  |
| `format` | `Intl.NumberFormatOptions` |  | How the number is written, for instance `{ style: "percent" }`. |
| `locale` | `Intl.LocalesArgument` |  | The language whose number format is used; the browser's by default. |
| `hint` | `string` |  |  |
| `disabled` | `boolean` | `false` |  |
| `labels` | `NumberFieldLabels` | required |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### NumberFieldLabels

| Field | Type | Description |
| --- | --- | --- |
| `decrease` | `string` |  |
| `increase` | `string` |  |

## Texts

Its `labels` property takes `decrease`, `increase`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
