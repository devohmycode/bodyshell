# Code block

Code to read and to copy: a header with the file's name or the language and a copy button, line numbers, lines picked out, long lines that scroll or wrap, and a small built-in colorizer. A tag shows while the code is still arriving. After the Code Block of affectUI and of beUI (MIT).

- **Module:** `agents` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/code-block`, or `npx create-bodyshell add code-block` in a project made by create-bodyshell
- **Import:** `import CodeBlock from '@/components/ui/bodyshell/CodeBlock.vue'`

## Example

```vue
<CodeBlock
  :code="SAMPLE.slice(0, written)"
  language="ts"
  filename="src/theme/custom.ts"
  line-numbers
  :highlight-lines="[4, 5]"
  :status="writing ? 'streaming' : 'complete'"
/>
```

From [`templates/vue/src/pages/gallery/GalleryAgentTools.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryAgentTools.vue#L339), where it builds and runs; the names it uses without defining them come from that page.

## CodeBlock

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `code` | `string` | required |  |
| `language` | `string` | `''` | "ts", "vue", "css", "json", "bash", "python"…; an unknown language is left plain. |
| `filename` | `string` |  |  |
| `lineNumbers` | `boolean` |  |  |
| `highlightLines` | `number[]` |  | The lines to set apart, counted from 1. |
| `maxHeight` | `string` | `'320px'` | Any CSS length from which the code scrolls. |
| `wrap` | `boolean` |  | Breaks the long lines instead of scrolling sideways. |
| `status` | `'complete' \| 'streaming'` | `'complete'` |  |

## Texts

It reads the vue-i18n keys `agents.writing`, `common.copied`, `common.copy`, `common.copyFailed`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
