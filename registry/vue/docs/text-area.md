# Text area

A labelled field for several lines of text, with a hint or an error message under it and, with a limit, a count of the characters typed out of it. It grows with its text from `rows` lines up to `maxRows`, then scrolls. After the catalogue of SIGMA-UI (MIT).

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/text-area`, or `npx create-bodyshell add text-area` in a project made by create-bodyshell
- **Import:** `import TextArea from '@/components/ui/bodyshell/TextArea.vue'`

## Example

```vue
<TextArea
  v-model="notes"
  :label="t('gallery.fields.text.notes')"
  :rows="2"
  :max-rows="6"
  :maxlength="400"
  :hint="t('gallery.fields.text.notesHint')"
  :error="notes.length > 300 ? t('gallery.fields.text.notesError') : undefined"
/>
<TextArea v-model="archivedNotes" :label="t('gallery.fields.text.archived')" :rows="2" disabled />
```

From [`templates/vue/src/pages/gallery/GalleryFields.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryFields.vue#L114), where it builds and runs; the names it uses without defining them come from that page.

## TextArea

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | required |  |
| `placeholder` | `string` |  |  |
| `hint` | `string` |  |  |
| `error` | `string` |  |  |
| `rows` | `number` | `4` | The lines shown when empty. |
| `maxRows` | `number` | `10` | The lines it grows to before it scrolls. |
| `maxlength` | `number` |  | Shows a count of the characters typed, out of this many. |
| `disabled` | `boolean` |  |  |
| `modelValue` (`v-model`) | `string` | required |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string` |  |
