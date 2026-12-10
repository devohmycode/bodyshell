# Attachment list

The files joined to a message: as tiles with a preview, as chips in a line, or as rows with their details. A file being sent shows its progress, a failed one its error; each can have a remove button (with `removable`). After the Attachment of assistant-ui (MIT) and the Attachments of AI Elements and AI Elements Vue (Apache 2.0).

- **Module:** `agents` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/attachment-list`, or `npx create-bodyshell add attachment-list` in a project made by create-bodyshell
- **Import:** `import AttachmentList from '@/components/ui/bodyshell/AttachmentList.vue'`

## Example

```vue
<p class="gallery-note">{{ t('gallery.agents.around.inline') }}</p>
<AttachmentList :items="FILES.slice(0, 3)" variant="inline" />
<p class="gallery-note">{{ t('gallery.agents.around.list') }}</p>
<AttachmentList class="demo-narrow" :items="rows" variant="list" removable />
```

From [`templates/vue/src/pages/gallery/GalleryAgentsMore.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryAgentsMore.vue#L336), where it builds and runs; the names it uses without defining them come from that page.

## AttachmentList

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `AttachmentItem[]` | required |  |
| `variant` | `'grid' \| 'inline' \| 'list'` | `'grid'` | Tiles with a preview, chips in a line, or rows with details. |
| `removable` | `boolean` |  | Shows a button to remove each file. |
| `label` | `string` |  | Names the list for a screen reader. |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `remove` | `id: string` |  |

## Types

The same file exports them.

### AttachmentItem

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` |  |
| `name` | `string` |  |
| `type?` | `string` | The media type: "image/png", "application/pdf"… |
| `size?` | `string` | The size, written out: "1.2 MB". |
| `url?` | `string` | An address the picture can be shown from. |
| `progress?` | `number` | How far the sending is, from 0 to 1; left out once the file is in. |
| `error?` | `string` | Why the sending failed. |

### AttachmentKind

`'image' | 'video' | 'audio' | 'code' | 'archive' | 'sheet' | 'text' | 'file'`

## Texts

It reads the vue-i18n keys `agents.attachments.label`, `agents.attachments.remove`, `agents.attachments.uploading`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
