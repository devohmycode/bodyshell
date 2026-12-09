# Generation presets

Presets of a generation: camera moves, and styles that each carry a weight. The camera tiles play their move under the pointer and have an intensity; the style chips can be reordered by the keyboard or the pointer, or removed. The choices come from lib/generation.ts; what the model does not take is greyed.

- **Module:** `generate` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/generation-presets`, or `npx create-bodyshell add generation-presets` in a project made by create-bodyshell
- **Import:** `import { CameraPresets, StylePresets } from "@/components/ui/bodyshell/generation-presets"`
- **Brings along:** `button`, `dropdown-menu`, `popover`, `slider`, `sortable-list`

## Example

```tsx
<CameraPresets
  value={settings.camera}
  onValueChange={(camera) => setSettings((current) => ({ ...current, camera }))}
  disabled={!takes(model, "camera")}
  labels={t.ui.cameraPresets}
/>
<StylePresets
  options={stylesOf(texts.styles)}
  value={settings.styles}
  onValueChange={(styles) => setSettings((current) => ({ ...current, styles }))}
  disabled={!takes(model, "styles")}
  labels={t.ui.stylePresets}
  sortLabels={t.ui.sortable}
/>
```

From [`templates/react/src/pages/gallery/GenerateGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/GenerateGallery.tsx#L283), where it builds and runs; the names it uses without defining them come from that page.

## CameraPresets

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `CameraChoice \| null` | required |  |
| `onValueChange` | `(value: CameraChoice \| null) => void` | required |  |
| `labels` | `CameraPresetsLabels` | required |  |
| `disabled` | `boolean` | `false` | When the model takes no camera move: the tiles are greyed. |
| `className` | `string` |  |  |

## StylePresets

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `options` | `ReadonlyArray<StyleOption>` | required |  |
| `value` | `ReadonlyArray<StyleChoice>` | required |  |
| `onValueChange` | `(value: ReadonlyArray<StyleChoice>) => void` | required |  |
| `labels` | `StylePresetsLabels` | required |  |
| `sortLabels` | `SortableLabels` | required | What the handles say as a style moves: the texts of the sortable lists. |
| `disabled` | `boolean` | `false` | When the model takes no style: the chips are greyed. |
| `className` | `string` |  |  |

## Types

The same file exports them.

### CameraPresetsLabels

| Field | Type | Description |
| --- | --- | --- |
| `camera` | `string` | Names the tiles. |
| `none` | `string` |  |
| `moves` | `Readonly<Record<CameraMove, string>>` |  |
| `intensity` | `string` |  |

### StyleOption

A style the app offers.

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` |  |
| `label` | `string` |  |

### StylePresetsLabels

| Field | Type | Description |
| --- | --- | --- |
| `styles` | `string` | Names the chips. |
| `add` | `string` |  |
| `empty` | `string` |  |
| `weight` | `(style: string) => string` | Names the weight of a style. |
| `remove` | `(style: string) => string` |  |

## Texts

Its `labels` property takes `camera`, `none`, `moves`, `intensity`, `styles`, `add`, `empty`, `weight`, `remove`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
