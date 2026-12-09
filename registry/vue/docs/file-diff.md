# File diff

A change to a file: its path, how many lines came and went, and the lines themselves with their old and new numbers, added ones on a green ground and removed ones on a red one. A tag shows while the change is still arriving. After the File Diff of beUI (MIT).

- **Module:** `agents` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/file-diff`, or `npx create-bodyshell add file-diff` in a project made by create-bodyshell
- **Import:** `import FileDiff from '@/components/ui/bodyshell/FileDiff.vue'`

## Example

```vue
<FileDiff file="src/theme/themes.ts" :lines="DIFF" />
```

From [`templates/vue/src/pages/gallery/GalleryAgentTools.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryAgentTools.vue#L230), where it builds and runs; the names it uses without defining them come from that page.

## FileDiff

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `file` | `string` | required | The file's path. |
| `lines` | `DiffLine[]` | required |  |
| `status` | `'complete' \| 'streaming'` | `'complete'` |  |
| `maxHeight` | `string` | `'260px'` | Any CSS length from which the lines scroll. |

## Types

The same file exports them.

### DiffLine

| Field | Type | Description |
| --- | --- | --- |
| `type` | `'added' \| 'removed' \| 'context'` |  |
| `oldLine?` | `number` |  |
| `newLine?` | `number` |  |
| `content` | `string` |  |

## Texts

It reads the vue-i18n keys `agents.lines.added`, `agents.lines.addedLine`, `agents.lines.removed`, `agents.lines.removedLine`, `agents.writing`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
