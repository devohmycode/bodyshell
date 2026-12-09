# Model picker

The generation models of a catalogue, with what each one makes and its price: the modes, the longest output, the highest resolution. A deprecated model is marked; an unavailable one, or one that needs a paid plan, cannot be chosen. Only the models of a mode are listed when one is given. The catalogue comes from lib/generation.ts.

- **Module:** `generate` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/model-picker`, or `npx create-bodyshell add model-picker` in a project made by create-bodyshell
- **Import:** `import { ModelPicker } from "@/components/ui/bodyshell/model-picker"`
- **Brings along:** `badge`, `dropdown-menu`

## Example

```tsx
<ModelPicker
  models={models}
  value={settings.modelId}
  onValueChange={(id) => {
    const chosen = models.find((candidate) => candidate.id === id);
    if (chosen !== undefined) setSettings((current) => fitSettings(current, chosen).settings);
  }}
  labels={t.ui.modelPicker}
/>
```

From [`templates/react/src/pages/gallery/GenerateGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/GenerateGallery.tsx#L260), where it builds and runs; the names it uses without defining them come from that page.

## ModelPicker

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `models` | `ReadonlyArray<GenerationModel>` | required |  |
| `value` | `string` | required | The id of the model in use. |
| `onValueChange` | `(id: string) => void` | required |  |
| `mode` | `GenerationMode` |  | Lists only the models of this mode. |
| `labels` | `ModelPickerLabels` | required |  |
| `disabled` | `boolean` | `false` |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### ModelPickerLabels

| Field | Type | Description |
| --- | --- | --- |
| `model` | `string` | Names the menu. |
| `modes` | `Readonly<Record<GenerationMode, string>>` |  |
| `status` | `Readonly<Record<Exclude<ModelStatus, "available">, string>>` |  |
| `upTo` | `(seconds: number) => string` | The longest output: "up to 8 s". |
| `price` | `(amount: number, unit: string, per: ModelPricing["per"]) => string` | The price: "12 credits a second", "1 credit an output". |

## Texts

Its `labels` property takes `model`, `modes`, `status`, `upTo`, `price`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
