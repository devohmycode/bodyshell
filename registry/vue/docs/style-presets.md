# Style presets

Styles for a generation, in chips that each carry a weight and can be reordered by the keyboard or the pointer, added from a menu or removed. Space lifts a chip by its handle, the arrows move it, Space drops it and Escape puts it back. The choices come from shared/generation.ts; when the model takes no style, the chips are greyed.

- **Module:** `generate` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/style-presets`, or `npx create-bodyshell add style-presets` in a project made by create-bodyshell
- **Import:** `import StylePresets from '@/components/ui/bodyshell/StylePresets.vue'`
- **Brings along:** `button`, `dropdown-menu`, `popover`, `slider-control`

## Example

```vue
<StylePresets v-model="settings.styles" :options="styles" :disabled="!takes(model, 'styles')" />
```

From [`templates/vue/src/pages/gallery/GalleryGenerate.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryGenerate.vue#L344), where it builds and runs; the names it uses without defining them come from that page.

## StylePresets

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `options` | `StyleOption[]` | required |  |
| `disabled` | `boolean` |  | When the model takes no style. |
| `modelValue` (`v-model`) | `StyleChoice[]` | required |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: StyleChoice[]` |  |

## Types

The same file exports them.

### StyleOption

A style the app offers.

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` |  |
| `label` | `string` |  |

## Texts

It reads the vue-i18n keys `controls.sortable.canceled`, `controls.sortable.handle`, `controls.sortable.instructions`, `controls.sortable.…`, `generation.styles.add`, `generation.styles.empty`, `generation.styles.remove`, `generation.styles.styles`, `generation.styles.weight`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
