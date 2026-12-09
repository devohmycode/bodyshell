# Questionnaire

The agent stops to ask: a question, a few answers to pick from, and room for another answer in the reader's words. Once answered, the card folds to a receipt of the question and the choice. After the Questionnaire of shadcn/ui (MIT) and the Option list of assistant-ui (MIT).

- **Module:** `agents` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/questionnaire`, or `npx create-bodyshell add questionnaire` in a project made by create-bodyshell
- **Import:** `import { Questionnaire } from "@/components/ui/bodyshell/questionnaire"`
- **Brings along:** `button`

## Example

```tsx
<Questionnaire
  question={texts.database}
  description={texts.databaseHint}
  options={databases}
  allowOther
  onSubmit={(values, other) => setDatabase({ values, other })}
  onSkip={() => setDatabase("skipped")}
  labels={questionLabels}
  className="max-w-md"
  {...(database === undefined ? {} : { answer: database })}
/>
```

From [`templates/react/src/pages/gallery/AgentsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/AgentsMore.tsx#L434), where it builds and runs; the names it uses without defining them come from that page.

## Questionnaire

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `question` | `string` | required |  |
| `description` | `string` |  |  |
| `options` | `ReadonlyArray<QuestionOption>` | required |  |
| `multiple` | `boolean` | `false` | Several answers can be picked. |
| `allowOther` | `boolean` | `false` | Adds a field for an answer that is not in the list. |
| `answer` | `string` |  | The answer given, in words; with it, the card is a receipt. |
| `onSubmit` | `(values: ReadonlyArray<string>, other: string \| undefined) => void` | required | Called with the values picked and the free answer, if any. |
| `onSkip` | `() => void` |  | Without it, no button to leave the question unanswered. |
| `labels` | `QuestionnaireLabels` | required |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### QuestionOption

| Field | Type | Description |
| --- | --- | --- |
| `value` | `string` |  |
| `label` | `string` |  |
| `description?` | `string` | A line under the label: what picking it leads to. |

### QuestionnaireLabels

| Field | Type | Description |
| --- | --- | --- |
| `submit` | `string` |  |
| `skip` | `string` |  |
| `other` | `string` | The free answer's field: "Another answer". |
| `answered` | `string` | Said before the receipt's answer: "Answer:". |

## Texts

Its `labels` property takes `submit`, `skip`, `other`, `answered`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
