# Combo box

A field that picks one option from a list: a labelled box where typing filters the choices, a button that shows them all, and a line when nothing matches. After the catalogue of SIGMA-UI (MIT).

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/combo-box`, or `npx create-bodyshell add combo-box` in a project made by create-bodyshell
- **Import:** `import ComboBox from '@/components/ui/bodyshell/ComboBox.vue'`

## Example

```vue
<ComboBox
  v-model="language"
  :options="languages"
  :label="t('gallery.fields.combo.language')"
  :placeholder="t('gallery.fields.combo.placeholder')"
/>
```

From [`templates/vue/src/pages/gallery/GalleryFields.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryFields.vue#L144), where it builds and runs; the names it uses without defining them come from that page.

## ComboBox

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `options` | `ComboOption[]` | required |  |
| `label` | `string` | required |  |
| `placeholder` | `string` |  |  |
| `emptyText` | `string` |  | Shown when nothing matches what was typed. |
| `disabled` | `boolean` |  |  |
| `modelValue` (`v-model`) | `string \| undefined` | required | The value of the option chosen. |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string \| undefined` |  |

## Types

The same file exports them.

### ComboOption

| Field | Type | Description |
| --- | --- | --- |
| `value` | `string` |  |
| `label` | `string` |  |
| `disabled?` | `boolean` |  |

## Texts

It reads the vue-i18n keys `controls.combo.empty`, `controls.combo.placeholder`, `controls.combo.showChoices`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
