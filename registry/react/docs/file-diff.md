# File diff

A change to a file: its name, how many lines came and went, and the lines themselves with their old and new numbers, added ones on a green ground and removed ones on a red one. After the File Diff of beUI (MIT), on this folder's collapsible.

- **Module:** `agents` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/file-diff`, or `npx create-bodyshell add file-diff` in a project made by create-bodyshell
- **Import:** `import { FileDiff } from "@/components/ui/bodyshell/file-diff"`
- **Brings along:** `collapsible`, `thinking-loader`

## Example

```tsx
<FileDiff file="src/theme/bundledThemes.ts" lines={DIFF} labels={diffLabels} />
```

From [`templates/react/src/pages/gallery/AgentsGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/AgentsGallery.tsx#L586), where it builds and runs; the names it uses without defining them come from that page.

## FileDiff

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `file` | `string` | required | The file's path. |
| `lines` | `ReadonlyArray<DiffLine>` | required |  |
| `open` | `boolean` |  |  |
| `defaultOpen` | `boolean` | `true` |  |
| `onOpenChange` | `(open: boolean) => void` |  |  |
| `status` | `"complete" \| "streaming"` | `"complete"` |  |
| `maxHeight` | `number` | `260` | Height, in pixels, from which the lines scroll. |
| `labels` | `{ /** The counts, said in full: "3 lines added". */ readonly added: (count: number) => st…` | required |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### DiffLine

| Field | Type | Description |
| --- | --- | --- |
| `type` | `"added" \| "removed" \| "context"` |  |
| `oldLine?` | `number` | The line's number before the change; none for an added line. |
| `newLine?` | `number` | The line's number after the change; none for a removed line. |
| `content` | `string` |  |

## Texts

Its `labels` property takes `added`, `removed`, `addedLine`, `removedLine`, `writing`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
