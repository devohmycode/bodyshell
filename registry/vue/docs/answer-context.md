# Answer context

Keep the cited passages even when a file is removed from the next message.

- **Module:** `agents` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/answer-context`, or `npx create-bodyshell add answer-context` in a project made by create-bodyshell
- **Import:** `import AnswerContext from '@/components/ui/bodyshell/AnswerContext.vue'`
- **Brings along:** `attachment-list`, `button`, `popover`, `context-meter`

## Example

```vue
<AnswerContext
  :model="t('gallery.agents.answerDemo.model')"
  :limit="4096"
  :measured="reported ? 1138 : null"
  :history-estimate="920"
  :citations="citations"
  :attachments="includedFiles"
  @remove="(id) => (includedFiles = includedFiles.filter((file) => file.id !== id))"
/>
```

From [`templates/vue/src/pages/gallery/GalleryAgentTools.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryAgentTools.vue#L360), where it builds and runs; the names it uses without defining them come from that page.

## AnswerContext

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `model` | `string \| null` | required |  |
| `limit` | `number \| null` | required |  |
| `measured` | `number \| null` | required | Reported by the model for the completed answer. |
| `citations` | `AnswerCitation[]` | required |  |
| `historyEstimate` | `number \| null` | required | The next message without files. Null means no estimate. |
| `attachments` | `ContextFile[]` | required |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `remove` | `id: string` |  |

## Types

The same file exports them.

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

It reads the vue-i18n keys `agents.answerContext.citation`, `agents.answerContext.estimate`, `agents.answerContext.history`, `agents.answerContext.measured`, `agents.answerContext.model`, `agents.answerContext.tokens`, `agents.answerContext.unavailable`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
