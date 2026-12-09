# File tree

The files a run touched, as a folder tree: folders open and shut, each file shows the lines it gained and lost, and a folder sums up its files. Picking a file selects it; the arrow keys walk the tree as in a file explorer. Added files are tinted and deleted ones struck through. After the File tree of assistant-ui (MIT) and of AI Elements and AI Elements Vue (Apache 2.0).

- **Module:** `agents` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/file-tree`, or `npx create-bodyshell add file-tree` in a project made by create-bodyshell
- **Import:** `import FileTree from '@/components/ui/bodyshell/FileTree.vue'`

## Example

```vue
<FileTree v-model:selected="selected" class="demo-narrow" :nodes="TREE" />
```

From [`templates/vue/src/pages/gallery/GalleryAgentsMore.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryAgentsMore.vue#L402), where it builds and runs; the names it uses without defining them come from that page.

## FileTree

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `nodes` | `FileTreeNode[]` | required |  |
| `defaultExpanded` | `string[]` |  | The folders open at first, by path ("src/components"); by default, all of them. |
| `label` | `string` |  | Names the tree for a screen reader. |
| `selected` (`v-model:selected`) | `string` |  | The path of the file in view. |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:selected` | `value: string` |  |

## Types

The same file exports them.

### FileChange

`'added' | 'modified' | 'deleted'`

### FileTreeNode

| Field | Type | Description |
| --- | --- | --- |
| `name` | `string` |  |
| `children?` | `FileTreeNode[]` | A folder's content; a node without children is a file. |
| `added?` | `number` |  |
| `removed?` | `number` |  |
| `change?` | `FileChange` |  |

## Texts

It reads the vue-i18n keys `agents.fileTree.changes.…`, `agents.fileTree.label`, `agents.lines.added`, `agents.lines.removed`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
