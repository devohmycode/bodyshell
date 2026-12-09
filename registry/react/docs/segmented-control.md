# Segmented control

A strip of side-by-side choices where exactly one is on, to switch a view or a mode in place; unlike tabs, it holds no panels. The arrow keys move the choice. After the SegmentedControl of the Bodyshell Vue template, on Base UI.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/segmented-control`, or `npx create-bodyshell add segmented-control` in a project made by create-bodyshell
- **Import:** `import { SegmentedControl } from "@/components/ui/bodyshell/segmented-control"`

## Example

```tsx
<SegmentedControl label={texts.layout} options={layouts} value={layout} onValueChange={setLayout} />
```

From [`templates/react/src/pages/gallery/ControlsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/ControlsMore.tsx#L162), where it builds and runs; the names it uses without defining them come from that page.

## SegmentedControl

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `options` | `ReadonlyArray<SegmentedOption>` | required |  |
| `value` | `string` | required |  |
| `onValueChange` | `(value: string) => void` | required |  |
| `label` | `string` | required | Names the strip for a screen reader. |
| `className` | `string` |  |  |

## Types

The same file exports them.

### SegmentedOption

| Field | Type | Description |
| --- | --- | --- |
| `value` | `string` |  |
| `label` | `string` |  |
