# Answer context

The cited passages belong to the answer. Removing files only affects the next message.

- **Module:** `agents` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/answer-context`, or `npx create-bodyshell add answer-context` in a project made by create-bodyshell
- **Import:** `import { AnswerContext } from "@/components/ui/bodyshell/answer-context"`
- **Brings along:** `progress`, `attachments`, `button`, `popover`, `spinner`, `context-meter`

## Example

```tsx
<AnswerContext
  model={texts.model}
  limit={4096}
  measured={reported ? 1138 : null}
  historyEstimate={920}
  citations={[
    { id: "radius", claim: texts.first, file: "theme.md", line: 7, excerpt: texts.firstExcerpt },
    { id: "sidebar", claim: texts.second, file: "layout.md", line: 18, excerpt: texts.secondExcerpt },
  ]}
  attachments={files}
  onRemove={(id) => setFiles((current) => current.filter((file) => file.id !== id))}
  labels={{ ...t.ui.answerContext, attachments: t.ui.attachments, meter: t.ui.context }}
/>
```

From [`templates/react/src/pages/gallery/AgentsGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/AgentsGallery.tsx#L730), where it builds and runs; the names it uses without defining them come from that page.

## AnswerContext

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `model` | `string \| null` | required |  |
| `limit` | `number \| null` | required |  |
| `measured` | `number \| null` | required | Reported by the model for the completed answer. |
| `citations` | `readonly AnswerCitation[]` | required |  |
| `historyEstimate` | `number \| null` | required | The next message without files. Null means no estimate. |
| `attachments` | `readonly ContextFile[]` | required |  |
| `onRemove` | `(id: string) => void` | required |  |
| `labels` | `{ readonly model: string; readonly measured: string; readonly estimate: string; readonly …` | required |  |

## Types

The same file exports them.

### AnswerContextProps

| Field | Type | Description |
| --- | --- | --- |
| `model` | `string \| null` |  |
| `limit` | `number \| null` |  |
| `measured` | `number \| null` | Reported by the model for the completed answer. |
| `citations` | `readonly AnswerCitation[]` |  |
| `historyEstimate` | `number \| null` | The next message without files. Null means no estimate. |
| `attachments` | `readonly ContextFile[]` |  |
| `onRemove` | `(id: string) => void` |  |
| `labels` | `{ readonly model: string; readonly measured: string; readonly estimate: string; readonly …` |  |

### AnswerCitation

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` |  |
| `claim` | `string` |  |
| `file` | `string` |  |
| `line` | `number` |  |
| `excerpt` | `string` |  |

### ContextFile

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` |  |
| `name` | `string` |  |
| `tokens` | `number \| null` |  |

## Texts

Its `labels` property takes `model`, `measured`, `estimate`, `history`, `unavailable`, `citation`, `tokens`, `attachments`, `meter`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
