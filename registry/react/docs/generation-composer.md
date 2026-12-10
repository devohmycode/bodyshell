# Generation composer

The bar that asks for a generation: the prompt, the mode, the model, the parameters and the Generate button with the cost before sending. It says why Generate is unavailable (empty or too long a prompt, a model that cannot be chosen, a balance too low), shows a refusal by moderation with the prompt kept, and can improve the prompt, to accept or undo. Changing the model adjusts the settings it takes and greys the others (lib/generation.ts).

- **Module:** `generate` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/generation-composer`, or `npx create-bodyshell add generation-composer` in a project made by create-bodyshell
- **Import:** `import { GenerationComposer } from "@/components/ui/bodyshell/generation-composer"`
- **Brings along:** `button`, `number-field`, `popover`, `tooltip`, `generation-params`, `badge`, `dropdown-menu`, `model-picker`, `segmented-control`, `spinner`

## Example

```tsx
<GenerationComposer
  models={models}
  settings={settings}
  onSettingsChange={setSettings}
  onGenerate={(request, chosen) => {
    const guided = withReferences(request, references, referenceMode, chosen.references ?? []);
    const sentRequest = refuse ? { ...guided, params: { ...guided.params, outcome: "blocked" } } : guided;
    setSent(
      queue.submit(
        sentRequest,
        chosen.adapter,
        chosen.expectedMs === undefined ? {} : { expectedMs: chosen.expectedMs },
      ),
    );
  }}
  busy={isSending(references, referenceMode)}
  onImprove={async (prompt) => {
    await wait(600);
    return texts.improve(prompt.trim());
  }}
  blocked={blocked}
  balance={{ amount: 150, unit: "credits" }}
  labels={t.ui.generationComposer}
  modelLabels={t.ui.modelPicker}
  paramLabels={paramLabels}
/>
```

From [`templates/react/src/pages/gallery/GenerateGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/GenerateGallery.tsx#L237), where it builds and runs; the names it uses without defining them come from that page.

## GenerationComposer

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `models` | `ReadonlyArray<GenerationModel>` | required |  |
| `settings` | `GenerationSettings` | required |  |
| `onSettingsChange` | `(settings: GenerationSettings) => void` | required |  |
| `onGenerate` | `(request: GenerationRequest, model: GenerationModel) => void` | required | The request to send, with the model that makes it: its `adapter` names the queue's adapter. |
| `onImprove` | `(prompt: string) => Promise<string>` |  | Rewrites a prompt, such as through a language model; without it, no Improve button. |
| `blocked` | `string \| null` | `null` | Why moderation refused the last request; the prompt stays to be edited. |
| `balance` | `{ readonly amount: number; readonly unit: string } \| null` | `null` | What the user has left to spend; Generate waits when the cost is higher. |
| `busy` | `boolean` | `false` | A request is being sent: Generate waits. |
| `labels` | `GenerationComposerLabels` | required |  |
| `modelLabels` | `ModelPickerLabels` | required |  |
| `paramLabels` | `GenerationParamsLabels` | required |  |
| `children` | `ReactNode` |  | What goes with the prompt, between it and the bar: the reference slots. |
| `className` | `string` |  |  |

## Types

The same file exports them.

### GenerationComposerLabels

| Field | Type | Description |
| --- | --- | --- |
| `prompt` | `string` | Names the field. |
| `placeholder` | `string` |  |
| `mode` | `string` | Names the choice of mode. |
| `generate` | `string` |  |
| `cost` | `(amount: number, unit: string, rate: number, seconds: number \| null, count: number) => st…` | The cost on the button, from its total, its rate, the seconds it counts and the outputs: "96 credits (12 × 8 s)". |
| `issues` | `Readonly<Record<ComposerIssue, string>>` | Why Generate is unavailable. |
| `length` | `(count: number, max: number) => string` | The length of the prompt, and the most the model takes. |
| `improve` | `string` |  |
| `improving` | `string` |  |
| `before` | `string` |  |
| `after` | `string` |  |
| `accept` | `string` |  |
| `discard` | `string` |  |
| `undo` | `string` |  |
| `blocked` | `string` | Titles a refusal by moderation. |
| `adjusted` | `(settings: string) => string` | Says the settings a change of model adjusted. |
| `shortcut` | `string` | Says that Ctrl and Enter generate. |

## Texts

Its `labels` property takes `prompt`, `placeholder`, `mode`, `generate`, `cost`, `issues`, `length`, `improve`, `improving`, `before`, `after`, `accept`, `discard`, `undo`, `blocked`, `adjusted`, `shortcut`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
