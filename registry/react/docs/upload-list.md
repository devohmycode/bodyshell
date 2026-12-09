# Upload list

The list of files being uploaded, each with its size, where it stands and its actions. A file waits, is being sent (a bar says how far), is sent, failed, was stopped, or is refused, with the reason; it can be stopped, sent again or taken off the list. The files come from a queue of uploads (lib/uploads.ts), which `useUploads` keeps for a component.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/upload-list`, or `npx create-bodyshell add upload-list` in a project made by create-bodyshell
- **Import:** `import { UploadList } from "@/components/ui/bodyshell/upload-list"`
- **Brings along:** `button`, `progress`

## Example

```tsx
<UploadList
  items={uploads.items}
  onCancel={uploads.cancel}
  onRetry={uploads.retry}
  onRemove={uploads.remove}
  locale={language}
  labels={t.ui.uploads}
/>
```

From [`templates/react/src/pages/gallery/ControlsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/ControlsMore.tsx#L677), where it builds and runs; the names it uses without defining them come from that page.

## UploadList

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `ReadonlyArray<UploadItem>` | required |  |
| `onCancel` | `(id: string) => void` | required | Stops a file that waits or is being sent. |
| `onRetry` | `(id: string) => void` | required | Sends again a file that failed or was stopped. |
| `onRemove` | `(id: string) => void` | required | Takes off the list a file that is no longer waiting or being sent. |
| `locale` | `Intl.LocalesArgument` |  | The language the sizes are written in: the browser's when left out. |
| `labels` | `UploadListLabels` | required |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### UploadListLabels

| Field | Type | Description |
| --- | --- | --- |
| `list` | `string` | Names the list. |
| `queued` | `string` |  |
| `sending` | `(percent: number) => string` | A sending under way: "Uploading: 40%". |
| `done` | `string` |  |
| `failed` | `(reason?: string) => string` | A failure, with the reason the application gave when it gave one. |
| `canceled` | `string` |  |
| `refusedType` | `string` |  |
| `refusedSize` | `(max: string) => string` | Over the size allowed, written out: "Over 2 MB". |
| `refusedCount` | `(max: number) => string` |  |
| `cancel` | `(name: string) => string` |  |
| `retry` | `(name: string) => string` |  |
| `remove` | `(name: string) => string` |  |

## Texts

Its `labels` property takes `list`, `queued`, `sending`, `done`, `failed`, `canceled`, `refusedType`, `refusedSize`, `refusedCount`, `cancel`, `retry`, `remove`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
