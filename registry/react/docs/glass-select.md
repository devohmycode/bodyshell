# Glass select

A select of liquid glass on a GlassStage: its list swells out of its button as one body of glass, held by a neck that stretches and snaps; closing plays the same motion backwards. From the keys it opens and closes at once: arrows, Home, End, a letter, Enter or Space to choose, Escape to close. Values from the liquid-glass kit (glass-select.tsx and glass-popup.tsx).

- **Module:** `glass` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/glass-select`, or `npx create-bodyshell add glass-select` in a project made by create-bodyshell
- **Import:** `import { GlassSelect } from "@/components/ui/bodyshell/glass-select"`
- **Brings along:** `glass-stage`

## Example

```tsx
<GlassStage className="flex h-[330px] items-start justify-center rounded-lg border pt-11">
  <Backdrop>
    <div className="absolute bottom-8 left-[10%] size-24 rounded-full bg-chart-5" />
    <div className="absolute top-[40%] right-[8%] h-16 w-36 rotate-12 rounded-2xl bg-chart-1" />
  </Backdrop>
  <GlassSelect
    label={texts.label}
    placeholder={texts.placeholder}
    options={[
      { value: "standard", label: texts.standard },
      { value: "express", label: texts.express },
      { value: "same-day", label: texts.sameDay },
      { value: "pickup", label: texts.pickup, disabled: true },
    ]}
  />
</GlassStage>
```

From [`templates/react/src/pages/gallery/GlassGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/GlassGallery.tsx#L327), where it builds and runs; the names it uses without defining them come from that page.

## GlassSelect

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `ReactNode` | required | The select's name, shown above it. |
| `placeholder` | `ReactNode` |  | What the button says while nothing is chosen. |
| `options` | `readonly GlassSelectOption[]` | required |  |
| `value` | `string \| undefined` |  | The value chosen, when the page holds it. |
| `defaultValue` | `string` |  | The value chosen at first, when the select holds it. |
| `onValueChange` | `(value: string) => void` |  |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### GlassSelectOption

One choice of a GlassSelect.

| Field | Type | Description |
| --- | --- | --- |
| `value` | `string` |  |
| `label` | `ReactNode` |  |
| `disabled?` | `boolean` |  |
