# Number field

A number field with its label: minus and plus buttons around the figure, bounds and a step, a number format (percent, currency…) and a hint under it. After the catalogue of SIGMA-UI (MIT).

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/number-field`, or `npx create-bodyshell add number-field` in a project made by create-bodyshell
- **Import:** `import NumberField from '@/components/ui/bodyshell/NumberField.vue'`

## Example

```vue
<NumberField v-model="copies" :label="t('gallery.fields.numbers.copies')" :min="1" :max="99" />
<NumberField
  v-model="zoom"
  :label="t('gallery.fields.numbers.zoom')"
  :min="0.25"
  :max="4"
  :step="0.25"
  :format-options="{ style: 'percent' }"
  :hint="t('gallery.fields.numbers.zoomHint')"
/>
```

From [`templates/vue/src/pages/gallery/GalleryFields.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryFields.vue#L129), where it builds and runs; the names it uses without defining them come from that page.

## NumberField

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | required |  |
| `min` | `number` |  |  |
| `max` | `number` |  |  |
| `step` | `number` |  |  |
| `formatOptions` | `Intl.NumberFormatOptions` |  | How the number is written, for instance `{ style: 'percent' }`. |
| `locale` | `string` |  | The language whose number format is used. |
| `hint` | `string` |  |  |
| `disabled` | `boolean` |  |  |
| `modelValue` (`v-model`) | `number` | required |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: number` |  |

## Texts

It reads the vue-i18n keys `controls.number.decrease`, `controls.number.increase`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
