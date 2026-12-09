# Glass tabs

A segmented control whose selection travels as a glass lens: at rest the lens is a flat highlight under the chosen option, it clears while it travels or is held and frosts back over where it lands. Drag it across, click an option or use the arrow keys. Values from the liquid-glass kit (glass-tabs, glass-lens).

- **Module:** `glass` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/glass-tabs`, or `npx create-bodyshell add glass-tabs` in a project made by create-bodyshell
- **Import:** `import { GlassTabs } from "@/components/ui/bodyshell/glass-tabs"`
- **Brings along:** `glass-stage`

## Example

```tsx
<GlassTabs
  label={texts.label}
  options={ranges.map((value) => ({ value, label: texts[value] }))}
  value={range}
  onValueChange={(value) => {
    const next = ranges.find((entry) => entry === value);
    if (next) setRange(next);
  }}
/>
```

From [`templates/react/src/pages/gallery/GlassGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/GlassGallery.tsx#L156), where it builds and runs; the names it uses without defining them come from that page.

## GlassTabs

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `options` | `readonly GlassTabsOption[]` | required |  |
| `value` | `string` |  | The chosen option's value, when the page holds it. |
| `defaultValue` | `string` |  | The option chosen at first, when the control holds it. |
| `onValueChange` | `(value: string) => void` |  |  |
| `label` | `string` | required | What the control is called for a screen reader. |

It also takes the props of `Omit<ComponentProps<"div">, "role" | "defaultValue" | "onChange">` (from `react`).

## Types

The same file exports them.

### GlassTabsOption

One option of the control.

| Field | Type | Description |
| --- | --- | --- |
| `value` | `string` |  |
| `label` | `string` |  |
