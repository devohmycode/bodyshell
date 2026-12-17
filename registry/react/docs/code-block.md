# Code block

Code to read and to copy: a header with the file's name or the language and a copy button, line numbers, lines picked out, long lines that scroll inside, and a small built-in colorizer. While the code streams, the header says so. After the Code Block of affectUI and of beUI (MIT).

- **Module:** `agents` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/code-block`, or `npx create-bodyshell add code-block` in a project made by create-bodyshell
- **Import:** `import { CodeBlock } from "@/components/ui/bodyshell/code-block"`
- **Brings along:** `button`, `thinking-loader`

## Example

```tsx
<CodeBlock
  code={SAMPLE.slice(0, written)}
  language="ts"
  filename="src/theme/custom.ts"
  highlightLines={[4, 5]}
  status={writing ? "streaming" : "complete"}
  labels={codeLabels}
/>
```

From [`templates/react/src/pages/gallery/AgentsGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/AgentsGallery.tsx#L674), where it builds and runs; the names it uses without defining them come from that page.

## CodeBlock

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `code` | `string` | required |  |
| `language` | `string` | `"text"` | Picks the colours: ts, tsx, js, json, css, bash, python, yaml, toml. |
| `filename` | `string` |  | Shown in the header in place of the language. |
| `showLineNumbers` | `boolean` | `true` |  |
| `highlightLines` | `ReadonlyArray<number>` | `[]` | Lines to pick out, counted from 1. |
| `maxHeight` | `number` | `320` | Height, in pixels, from which the code scrolls. |
| `wrap` | `boolean` | `false` | Breaks long lines instead of scrolling sideways. |
| `status` | `"complete" \| "streaming"` | `"complete"` |  |
| `labels` | `{ readonly copy: string; readonly copied: string; readonly copyFailed?: string; /** What …` | required |  |
| `className` | `string` |  |  |

## Texts

Its `labels` property takes `copy`, `copied`, `copyFailed`, `writing`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
