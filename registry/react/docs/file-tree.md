# File tree

The files a run touched, as a folder tree: folders open and shut, each file says how many lines it gained and lost, and a folder sums up its files. The arrow keys walk the tree as in a file explorer. After the File Tree of shadcn/ui (MIT) and of assistant-ui (MIT).

- **Module:** `agents` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/file-tree`, or `npx create-bodyshell add file-tree` in a project made by create-bodyshell
- **Import:** `import { FileTree } from "@/components/ui/bodyshell/file-tree"`

## Example

```tsx
<FileTree
  nodes={TREE}
  selected={selected}
  onSelect={setSelected}
  labels={fileTreeLabels}
  className="max-w-md"
/>
```

From [`templates/react/src/pages/gallery/AgentsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/AgentsMore.tsx#L337), where it builds and runs; the names it uses without defining them come from that page.

## FileTree

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `nodes` | `ReadonlyArray<FileTreeNode>` | required |  |
| `defaultExpanded` | `ReadonlyArray<string>` |  | The folders open at first, by path ("src/components"); by default, all of them. |
| `selected` | `string` |  | The path of the file in view. |
| `onSelect` | `(path: string) => void` |  | Called with a file's path; without it, the files cannot be chosen. |
| `labels` | `FileTreeLabels` | required |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### FileChange

`"added" | "modified" | "deleted"`

### FileTreeLabels

| Field | Type | Description |
| --- | --- | --- |
| `tree` | `string` | What the tree holds: "Changed files". |
| `added` | `(count: number) => string` |  |
| `removed` | `(count: number) => string` |  |
| `change` | `Readonly<Record<FileChange, string>>` |  |

### FileTreeNode

| Field | Type | Description |
| --- | --- | --- |
| `name` | `string` |  |
| `children?` | `ReadonlyArray<FileTreeNode>` | A folder's content; a node without children is a file. |
| `added?` | `number` |  |
| `removed?` | `number` |  |
| `change?` | `FileChange` |  |

## Texts

Its `labels` property takes `tree`, `added`, `removed`, `change`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
