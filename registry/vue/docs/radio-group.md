# Radio group

A set of radio buttons to choose one option: each has a label and an optional line under it, laid out in a column or in a row. After the catalogue of SIGMA-UI (MIT).

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/radio-group`, or `npx create-bodyshell add radio-group` in a project made by create-bodyshell
- **Import:** `import RadioGroup from '@/components/ui/bodyshell/RadioGroup.vue'`

## Example

```vue
<RadioGroup v-model="sync" :options="syncOptions" :label="t('gallery.controls.radios.label')" />
```

From [`templates/vue/src/pages/gallery/GalleryControls.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryControls.vue#L228), where it builds and runs; the names it uses without defining them come from that page.

## RadioGroup

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `options` | `RadioOption[]` | required |  |
| `label` | `string` | required |  |
| `orientation` | `'vertical' \| 'horizontal'` | `'vertical'` |  |
| `disabled` | `boolean` |  |  |
| `modelValue` (`v-model`) | `string` | required |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string` |  |

## Types

The same file exports them.

### RadioOption

| Field | Type | Description |
| --- | --- | --- |
| `value` | `string` |  |
| `label` | `string` |  |
| `description?` | `string` |  |
| `disabled?` | `boolean` |  |
