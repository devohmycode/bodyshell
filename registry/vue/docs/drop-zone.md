# Drop zone

An area to drop files on, which also opens the file picker with a click, Enter or Space. It lights up while files are dragged over it and gives every file with its `files` event: a queue of uploads (shared/uploads.ts) says which it refuses and why, and UploadList shows them.

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/drop-zone`, or `npx create-bodyshell add drop-zone` in a project made by create-bodyshell
- **Import:** `import DropZone from '@/components/ui/bodyshell/DropZone.vue'`

## Example

```vue
<!-- Every file goes to the queue of uploads, which applies the rules and sends with the application's function. -->
<DropZone :accept="uploadAccept" :hint="t('gallery.fields.uploads.hint')" @files="uploads.add" />
```

From [`templates/vue/src/pages/gallery/GalleryFields.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryFields.vue#L179), where it builds and runs; the names it uses without defining them come from that page.

## DropZone

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `accept` | `string[]` |  | What the file picker offers, as the `accept` of a file input: ".pdf", "image/*". Dropped files all come. |
| `multiple` | `boolean` | `true` | Several files at once; without it, the first one alone. |
| `disabled` | `boolean` | `false` |  |
| `hint` | `string` |  | What is taken, in words: "Images or PDF, up to 2 MB each". |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `files` | `files: File[]` |  |

## Texts

It reads the vue-i18n keys `controls.dropzone.prompt`, `controls.dropzone.release`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
