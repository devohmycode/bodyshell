# Color picker

A colour chosen from a swatch button that opens a card: an area for saturation and brightness, sliders for the hue and (with `alpha`) the opacity, a field for hex or `rgb()`, and named presets. The area and the sliders follow the pointer, dragged past the card's edge too, or the keys; the presets are a radio group. The value is a lowercase hex string. The pure part is `lib/color.ts`. Rewritten for Decurion after affectUI's Color Picker.

- **Module:** `core` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/color-picker`, or `npx create-bodyshell add color-picker` in a project made by create-bodyshell
- **Import:** `import { ColorPicker } from "@/components/ui/bodyshell/color-picker"`
- **Brings along:** `popover`

## Example

```tsx
<Row>
  <ColorPicker
    label="Accent"
    labels={colorPickerLabels}
    value={accent}
    onValueChange={setAccent}
    presets={PRESETS}
  />
  <ColorPicker
    label="Tint with opacity"
    labels={colorPickerLabels}
    value={tint}
    onValueChange={setTint}
    alpha
  />
</Row>
```

From [`templates/react/src/pages/ComponentsPage.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/ComponentsPage.tsx#L463), where it builds and runs; the names it uses without defining them come from that page.

## ColorPicker

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `labels` | `ColorPickerLabels` | required |  |
| `value` | `string` | required | Lowercase hex; `#rgb` and `rgb()` are read too. |
| `onValueChange` | `(value: string) => void` | required | Every change, while dragging too. |
| `alpha` | `boolean` | `false` | The opacity slider; without it, a value's opacity is dropped. |
| `presets` | `ReadonlyArray<ColorPreset>` | `NO_PRESETS` |  |
| `label` | `string` | required | What the colour is for: names the button ("Accent: #0190fe") and the card. |
| `showValue` | `boolean` | `true` | The hex beside the swatch; off, a square swatch button. |
| `align` | `"start" \| "center" \| "end"` | `"start"` |  |
| `side` | `"top" \| "bottom"` | `"bottom"` |  |
| `disabled` | `boolean` | `false` |  |
| `className` | `string` |  |  |
| `children` | `ReactNode` |  | Text after the swatch in place of the hex. |

## Types

The same file exports them.

### ColorPickerLabels

What the picker says, in the reader's language.

| Field | Type | Description |
| --- | --- | --- |
| `hues` | `Readonly<Record<HueName, string>>` | The name of each family of hues, said after a hue's degrees. |
| `area` | `string` |  |
| `areaValue` | `(saturation: number, brightness: number) => string` | The area's value, said as it moves. |
| `hue` | `string` |  |
| `opacity` | `string` |  |
| `field` | `string` |  |
| `presets` | `string` |  |

### ColorPreset

A preset: its colour, and the name a screen reader says.

| Field | Type | Description |
| --- | --- | --- |
| `value` | `string` |  |
| `label` | `string` |  |

## Texts

Its `labels` property takes `hues`, `area`, `areaValue`, `hue`, `opacity`, `field`, `presets`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
