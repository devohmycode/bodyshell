# Dropzone

An area to drop files on, which also opens the file picker with a click, Enter or Space. It lights up while files are dragged over it and hands every file to `onFiles`: a queue of uploads (lib/uploads.ts) says which it refuses and why, and upload-list.tsx shows them.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/dropzone`, or `npx create-bodyshell add dropzone` in a project made by create-bodyshell
- **Import:** `import { Dropzone } from "@/components/ui/bodyshell/dropzone"`

## Example

```tsx
{/* Every file goes to the queue of uploads, which applies the rules and sends with the application's function. */}
<Dropzone
  onFiles={uploads.add}
  accept={UPLOAD_ACCEPT}
  hint="Pictures or PDF, up to 2 MB each"
  labels={t.ui.dropzone}
/>
```

From [`templates/react/src/pages/gallery/ControlsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/ControlsMore.tsx#L619), where it builds and runs; the names it uses without defining them come from that page.

## Dropzone

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `onFiles` | `(files: File[]) => void` | required |  |
| `accept` | `ReadonlyArray<string>` |  | What the file picker offers, as the `accept` of a file input: ".pdf", "image/*". Dropped files all come. |
| `multiple` | `boolean` | `true` | Several files at once; without it, the first one alone. |
| `disabled` | `boolean` | `false` |  |
| `hint` | `ReactNode` |  | What is taken, in words: "Images or PDF, up to 2 MB each". |
| `labels` | `DropzoneLabels` | required |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### DropzoneLabels

| Field | Type | Description |
| --- | --- | --- |
| `prompt` | `string` | What to do: "Drop files here, or choose them". |
| `release` | `string` | While files are over the area: "Release to add the files". |

## Texts

Its `labels` property takes `prompt`, `release`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
