# Question card

The agent stops to ask: a question, answers to pick from (several with `multiple`), room for an answer of one's own (with `allowOther`) and a button to skip (with `skippable`). Once answered, the card folds to a receipt of the question and the answer. After the Option list and Question flow of assistant-ui (MIT) and the Question of AI Elements and AI Elements Vue (Apache 2.0).

- **Module:** `agents` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/question-card`, or `npx create-bodyshell add question-card` in a project made by create-bodyshell
- **Import:** `import QuestionCard from '@/components/ui/bodyshell/QuestionCard.vue'`
- **Brings along:** `button`

## Example

```vue
<QuestionCard
  class="demo-narrow"
  :question="t('gallery.agents.questions.database')"
  :description="t('gallery.agents.questions.databaseDescription')"
  :options="databases"
  allow-other
  skippable
  :answer="database"
  @submit="answerDatabase"
  @skip="database = t('gallery.agents.questions.skipped')"
/>
```

From [`templates/vue/src/pages/gallery/GalleryAgentsMore.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryAgentsMore.vue#L427), where it builds and runs; the names it uses without defining them come from that page.

## QuestionCard

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `question` | `string` | required |  |
| `description` | `string` |  |  |
| `options` | `QuestionOption[]` | required |  |
| `multiple` | `boolean` |  | Several answers can be picked. |
| `allowOther` | `boolean` |  | Adds a field for an answer that is not in the list. |
| `answer` | `string` |  | The answer given, in words; with it, the card is a receipt. |
| `skippable` | `boolean` |  | Shows a button to leave the question unanswered. |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `submit` | `values: string[], other: string \| undefined` | The values picked and the free answer, if any. |
| `skip` |  |  |

## Types

The same file exports them.

### QuestionOption

| Field | Type | Description |
| --- | --- | --- |
| `value` | `string` |  |
| `label` | `string` |  |
| `description?` | `string` | A line under the label: what picking it leads to. |

## Texts

It reads the vue-i18n keys `agents.question.answered`, `agents.question.other`, `agents.question.skip`, `agents.question.submit`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
