# Pin input

A code typed one character per cell: six cells by default, digits only by default, the focus moving on as each is filled; pasting fills them all. With `mask`, what is typed is hidden. It tells when every cell is filled. After the PinInput of the Bodyshell Vue template, on Base UI.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/pin-input`, or `npx create-bodyshell add pin-input` in a project made by create-bodyshell
- **Import:** `import { PinInput } from "@/components/ui/bodyshell/pin-input"`

## Example

```tsx
<div className="grid gap-1.5">
  <Caption>Verification code{code.length === 6 ? ": complete" : ""}</Caption>
  <PinInput
    label="Verification code"
    value={code}
    onValueChange={setCode}
    onComplete={(value) => notify(`Code ${value} entered`, "success")}
    labels={t.ui.pin}
  />
</div>
```

From [`templates/react/src/pages/gallery/ControlsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/ControlsMore.tsx#L182), where it builds and runs; the names it uses without defining them come from that page.

## PinInput

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | required |  |
| `value` | `string` | required | The characters typed so far, as one text. |
| `onValueChange` | `(value: string) => void` | required |  |
| `onComplete` | `(value: string) => void` |  | Every cell is filled. |
| `length` | `number` | `6` |  |
| `numeric` | `boolean` | `true` | Accepts digits only. |
| `mask` | `boolean` | `false` | Hides what is typed, like a password. |
| `disabled` | `boolean` | `false` |  |
| `labels` | `PinInputLabels` | required |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### PinInputLabels

| Field | Type | Description |
| --- | --- | --- |
| `character` | `(label: string, index: number, length: number) => string` | Names each cell: the field's label, the cell's place and the number of cells. |

## Texts

Its `labels` property takes `character`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
