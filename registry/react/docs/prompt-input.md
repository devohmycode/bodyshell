# Prompt input

Where a prompt is written: a field that grows with its text, a menu to add something, a choice of model, and a send button that becomes a stop button while an answer is on its way. Enter sends, Shift+Enter breaks the line. After the Prompt Input of beUI (MIT), on this folder's menu.

- **Module:** `agents` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/prompt-input`, or `npx create-bodyshell add prompt-input` in a project made by create-bodyshell
- **Import:** `import { PromptInput } from "@/components/ui/bodyshell/prompt-input"`
- **Brings along:** `button`, `dropdown-menu`

## Example

```tsx
<PromptInput
  placeholder={texts.conversation.placeholder}
  models={models}
  actions={actions}
  loading={busy}
  onSubmit={ask}
  onStop={() =>
    setTurns((all) =>
      all.map((turn) => (turn.id === liveId ? { ...turn, stoppedAt: turn.stage, stage: "complete" } : turn)),
    )
  }
  toolbar={
    <ContextMeter segments={contextOf(texts.context, TOKENS)} limit={200_000} labels={contextLabels} />
  }
  labels={promptLabels}
/>
```

From [`templates/react/src/pages/gallery/AgentsGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/AgentsGallery.tsx#L338), where it builds and runs; the names it uses without defining them come from that page.

## PromptInput

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` |  | The text, where the parent holds it. |
| `defaultValue` | `string` | `""` |  |
| `onValueChange` | `(value: string) => void` |  |  |
| `onSubmit` | `(value: string, model: string \| undefined) => void` |  | The trimmed text and the chosen model, on Enter or the send button. |
| `loading` | `boolean` | `false` | An answer is on its way: send becomes stop, and nothing is sent. |
| `onStop` | `() => void` |  |  |
| `models` | `ReadonlyArray<PromptModel>` | `[]` | The models of the menu; without any, there is no menu. |
| `model` | `string` |  |  |
| `defaultModel` | `string` |  |  |
| `onModelChange` | `(model: string) => void` |  |  |
| `actions` | `ReadonlyArray<PromptAction>` | `[]` | What the add menu offers; without any, there is no menu. |
| `onAction` | `(action: string) => void` |  |  |
| `toolbar` | `React.ReactNode` |  | More controls, between the add menu and the model. |
| `placeholder` | `string` |  |  |
| `disabled` | `boolean` | `false` |  |
| `minRows` | `number` | `2` | Height of the empty field, in lines, and the height it grows to. |
| `maxRows` | `number` | `8` |  |
| `labels` | `PromptInputLabels` | required |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### PromptAction

| Field | Type | Description |
| --- | --- | --- |
| `value` | `string` |  |
| `label` | `string` |  |
| `icon?` | `React.ReactNode` |  |

### PromptInputLabels

| Field | Type | Description |
| --- | --- | --- |
| `input` | `string` | Names the field for a screen reader. |
| `add` | `string` |  |
| `model` | `string` |  |
| `send` | `string` |  |
| `stop` | `string` |  |

### PromptModel

| Field | Type | Description |
| --- | --- | --- |
| `value` | `string` |  |
| `label` | `string` |  |
| `description?` | `string` | A second, quiet line in the menu: what the model is good at. |

## Texts

Its `labels` property takes `input`, `add`, `model`, `send`, `stop`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
