# Rich text editor

A rich text editor on Tiptap (MIT), which takes and gives Markdown. Its toolbar and the usual shortcuts set bold, italic, headings, lists, quotes, code and links; typing Markdown ("# ", "- ", "**bold**") does the same. Pasted text keeps its structure and loses its styles. A chip, such as a tag or a mention, is one thing in the line: one Backspace removes it. `v-model` holds the Markdown.

- **Module:** `editor` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/rich-text-editor`, or `npx create-bodyshell add rich-text-editor` in a project made by create-bodyshell
- **Import:** `import RichTextEditor from '@/components/ui/bodyshell/RichTextEditor.vue'`
- **Brings along:** `button`, `popover`, `text-field`

## Example

```vue
<!-- The value is Markdown; a chip is put in from outside, through the editor's ref. -->
<RichTextEditor ref="editor" v-model="text" :placeholder="t('gallery.editor.placeholder')" />
<div class="gallery-row">
  <AppButton @click="editor?.insertChip({ kind: 'tag', id: 'urgent', label: t('gallery.editor.tag') })">
    {{ t('gallery.editor.insertTag') }}
  </AppButton>
  <AppButton @click="editor?.insertChip({ kind: 'mention', id: 'ada', label: t('gallery.editor.mention') })">
    {{ t('gallery.editor.insertMention') }}
  </AppButton>
</div>
```

From [`templates/vue/src/pages/gallery/GalleryEditor.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryEditor.vue#L30), where it builds and runs; the names it uses without defining them come from that page.

## RichTextEditor

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `placeholder` | `string` |  |  |
| `disabled` | `boolean` | `false` |  |
| `modelValue` (`v-model`) | `string` | required | The text, in Markdown. |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string` |  |

## Texts

It reads the vue-i18n keys `editor.content`, `editor.link`, `editor.linkApply`, `editor.linkRemove`, `editor.linkUrl`, `editor.toolbar`, `editor.…`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
