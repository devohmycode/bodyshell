# Tags input

A field that turns what is typed into tags: Enter or a comma adds one, leaving the field or pasting does too, and each tag has a button to remove it. A hint can sit under it, and `max` caps the number of tags. After the catalogue of SIGMA-UI (MIT).

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/tags-input`, or `npx create-bodyshell add tags-input` in a project made by create-bodyshell
- **Import:** `import TagsInput from '@/components/ui/bodyshell/TagsInput.vue'`

## Example

```vue
<TagsInput
  v-model="tags"
  :label="t('gallery.fields.tags.label')"
  :placeholder="t('gallery.fields.tags.placeholder')"
  :hint="t('gallery.fields.tags.hint')"
/>
```

From [`templates/vue/src/pages/gallery/GalleryFields.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryFields.vue#L155), where it builds and runs; the names it uses without defining them come from that page.

## TagsInput

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | required |  |
| `placeholder` | `string` |  |  |
| `hint` | `string` |  |  |
| `max` | `number` |  | The most tags that can be entered. |
| `disabled` | `boolean` |  |  |
| `modelValue` (`v-model`) | `string[]` | required |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string[]` |  |

## Texts

It reads the vue-i18n keys `controls.tags.remove`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
