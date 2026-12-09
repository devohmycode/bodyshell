# Attachments

The files joined to a message: as tiles with a preview, as chips in a line of text, or as rows with their details. A file being sent shows how far it is, a failed one says why, and each can be removed. After the Attachments of AI Elements (Apache-2.0) and of assistant-ui (MIT).

- **Module:** `agents` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/attachments`, or `npx create-bodyshell add attachments` in a project made by create-bodyshell
- **Import:** `import { Attachments } from "@/components/ui/bodyshell/attachments"`
- **Brings along:** `progress`

## Example

```tsx
<Attachments items={allFiles.slice(0, 3)} variant="inline" labels={attachmentsLabels} />
```

From [`templates/react/src/pages/gallery/AgentsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/AgentsMore.tsx#L129), where it builds and runs; the names it uses without defining them come from that page.

## Attachments

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `ReadonlyArray<AttachmentData>` | required |  |
| `variant` | `AttachmentVariant` | `"grid"` | Tiles with a preview, chips in a line, or rows with details. |
| `onRemove` | `(id: string) => void` |  | Called with a file's id; without it, no remove button. |
| `labels` | `AttachmentsLabels` | required |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### AttachmentData

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` |  |
| `name` | `string` |  |
| `type?` | `string` | The media type: "image/png", "application/pdf"… |
| `size?` | `string` | The size, written out: "1,2 Mo". |
| `url?` | `string` | An address the picture can be shown from. |
| `progress?` | `number` | How far the sending is, from 0 to 1; left out once the file is in. |
| `error?` | `string` | Why the sending failed. |

### AttachmentKind

`"image" | "video" | "audio" | "code" | "archive" | "sheet" | "text" | "file"`

### AttachmentsLabels

| Field | Type | Description |
| --- | --- | --- |
| `list` | `string` | What the list holds: "Attachments". |
| `remove` | `(name: string) => string` |  |
| `sending` | `(percent: number) => string` | A sending under way: "Envoi : 40 %". |
| `percent` | `(percent: number) => string` | The figure alone, as it is written: "40 %". |

### AttachmentVariant

`"grid" | "inline" | "list"`

## Texts

Its `labels` property takes `list`, `remove`, `sending`, `percent`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
