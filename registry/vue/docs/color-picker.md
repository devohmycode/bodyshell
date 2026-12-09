# Color picker

A colour chosen from a swatch button that opens a card: an area for saturation and brightness, sliders for the hue and (with `alpha`) the opacity, a field for hex or `rgb()`, and named presets. The area and the sliders follow the pointer, dragged past the card's edge too, or the keys; the presets are a radio group. The value is a lowercase hex string; the pure part is `shared/color.ts`. After the ColorPicker of the Bodyshell React template.

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/color-picker`, or `npx create-bodyshell add color-picker` in a project made by create-bodyshell
- **Import:** `import ColorPicker from '@/components/ui/bodyshell/ColorPicker.vue'`

## Example

```vue
<ColorPicker v-model="accent" :label="t('gallery.controls.color.accent')" :presets="colorPresets" />
<ColorPicker v-model="tint" :label="t('gallery.controls.color.tint')" alpha />
```

From [`templates/vue/src/pages/gallery/GalleryControls.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryControls.vue#L249), where it builds and runs; the names it uses without defining them come from that page.

## ColorPicker

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | required | What the colour is for: names the button ("Accent: #0190FE") and the card. |
| `alpha` | `boolean` |  | The opacity slider; without it, a value's opacity is dropped. |
| `presets` | `ColorPreset[]` | `[]` |  |
| `showValue` | `boolean` | `true` | The hex beside the swatch; off, a square swatch button. |
| `align` | `'start' \| 'center' \| 'end'` | `'start'` |  |
| `side` | `'top' \| 'bottom'` | `'bottom'` |  |
| `disabled` | `boolean` |  |  |
| `modelValue` (`v-model`) | `string` | required | Lowercase hex; `#rgb` and `rgb()` are read too. It changes while dragging too. |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string` |  |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `default` |  | The default slot replaces the hex after the swatch. |

## Types

The same file exports them.

### ColorPreset

| Field | Type | Description |
| --- | --- | --- |
| `value` | `string` |  |
| `label` | `string` | The name a screen reader says. |

## Texts

It reads the vue-i18n keys `controls.colorPicker.area`, `controls.colorPicker.areaValue`, `controls.colorPicker.field`, `controls.colorPicker.hue`, `controls.colorPicker.hues.…`, `controls.colorPicker.opacity`, `controls.colorPicker.presets`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
