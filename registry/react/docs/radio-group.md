# Radio group

A set of radio buttons to choose one option: each has a label and an optional line under it, laid out in a column or in a row. After the RadioGroup of the Bodyshell Vue template, on Base UI.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/radio-group`, or `npx create-bodyshell add radio-group` in a project made by create-bodyshell
- **Import:** `import { RadioGroup } from "@/components/ui/bodyshell/radio-group"`

## Example

```tsx
<RadioGroup label={texts.sync} options={syncs} value={sync} onValueChange={setSync} />
```

From [`templates/react/src/pages/gallery/ControlsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/ControlsMore.tsx#L163), where it builds and runs; the names it uses without defining them come from that page.

## RadioGroup

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `options` | `ReadonlyArray<RadioOption>` | required |  |
| `value` | `string` | required |  |
| `onValueChange` | `(value: string) => void` | required |  |
| `label` | `string` | required | Names the group for a screen reader. |
| `orientation` | `"vertical" \| "horizontal"` | `"vertical"` |  |
| `disabled` | `boolean` | `false` |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### RadioOption

| Field | Type | Description |
| --- | --- | --- |
| `value` | `string` |  |
| `label` | `string` |  |
| `description?` | `string` |  |
| `disabled?` | `boolean` |  |
