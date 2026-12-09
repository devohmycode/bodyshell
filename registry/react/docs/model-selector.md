# Model selector

Two controls side by side: one picks the model, in a list that a field filters and that groups the models by provider under their marks; the other picks how hard the model thinks. After the Model Selector of shadcn/ui (MIT) and of assistant-ui (MIT), on Base UI's combobox.

- **Module:** `agents` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/model-selector`, or `npx create-bodyshell add model-selector` in a project made by create-bodyshell
- **Import:** `import { ModelSelector } from "@/components/ui/bodyshell/model-selector"`
- **Brings along:** `dropdown-menu`, `provider-icon`

## Example

```tsx
<ModelSelector
  models={modelsOf(texts)}
  value={model}
  onValueChange={setModel}
  efforts={effortsOf(texts.efforts)}
  effort={effort}
  onEffortChange={setEffort}
  labels={modelLabels}
/>
```

From [`templates/react/src/pages/gallery/AgentsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/AgentsMore.tsx#L102), where it builds and runs; the names it uses without defining them come from that page.

## ModelSelector

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `models` | `ReadonlyArray<ModelOption>` | required |  |
| `value` | `string` | required | The id of the model in use. |
| `onValueChange` | `(id: string) => void` | required |  |
| `efforts` | `ReadonlyArray<EffortOption>` |  | The levels of the second control; without them, the model alone. |
| `effort` | `string` |  |  |
| `onEffortChange` | `(id: string) => void` |  |  |
| `disabled` | `boolean` | `false` |  |
| `labels` | `ModelSelectorLabels` | required |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### EffortOption

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` |  |
| `label` | `string` |  |

### ModelOption

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` |  |
| `label` | `string` |  |
| `provider` | `string` | The provider's id in `lib/providers.ts`; the models are grouped by it. |
| `description?` | `string` | A few words under the name: what the model is good at. |
| `tag?` | `string` | A short tag at the end of the line: "Nouveau", "200 k". |

### ModelSelectorLabels

| Field | Type | Description |
| --- | --- | --- |
| `model` | `string` | What the first control chooses: "Model". |
| `search` | `string` | The filter field: "Search for a model". |
| `empty` | `string` | When the filter finds nothing: "No model matches.". |
| `effort` | `string` | What the second control chooses: "Reasoning effort". |

## Texts

Its `labels` property takes `model`, `search`, `empty`, `effort`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
