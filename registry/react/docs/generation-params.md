# Generation params

The parameters of a generation in compact chips: aspect ratio, resolution, duration, number of outputs, seed and frame rate. Each chip opens its choices; the aspect ratios are drawn at their proportions, the seed has a lock and a die. What the model does not take is greyed, with the reason. The settings and the model come from lib/generation.ts.

- **Module:** `generate` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/generation-params`, or `npx create-bodyshell add generation-params` in a project made by create-bodyshell
- **Import:** `import { GenerationParams } from "@/components/ui/bodyshell/generation-params"`
- **Brings along:** `button`, `number-field`, `popover`, `tooltip`

## Example

```tsx
<GenerationParams
  model={model}
  settings={settings}
  onChange={(change) => setSettings((current) => ({ ...current, ...change }))}
  labels={paramLabels}
/>
```

From [`templates/react/src/pages/gallery/GenerateGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/GenerateGallery.tsx#L326), where it builds and runs; the names it uses without defining them come from that page.

## GenerationParams

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `model` | `GenerationModel` | required |  |
| `settings` | `GenerationSettings` | required |  |
| `onChange` | `(change: Partial<GenerationSettings>) => void` | required | The settings changed: only what changed. |
| `labels` | `GenerationParamsLabels` | required |  |
| `disabled` | `boolean` | `false` |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### GenerationParamsLabels

| Field | Type | Description |
| --- | --- | --- |
| `params` | `string` | Names the bar. |
| `settings` | `Readonly<Record<SettingKey, string>>` | The name of each setting. |
| `untaken` | `(setting: string, model: string) => string` | Says that the model does not take a setting: its name, the model's. |
| `valueUntaken` | `(model: string) => string` | Says that the model does not take a value. |
| `seconds` | `(seconds: number) => string` |  |
| `outputs` | `(count: number) => string` |  |
| `fps` | `(fps: number) => string` |  |
| `randomSeed` | `string` | The seed chip while each request draws a new one. |
| `seed` | `(seed: number) => string` |  |
| `lockSeed` | `string` |  |
| `rollSeed` | `string` |  |
| `number` | `NumberFieldLabels` |  |

## Texts

Its `labels` property takes `params`, `settings`, `untaken`, `valueUntaken`, `seconds`, `outputs`, `fps`, `randomSeed`, `seed`, `lockSeed`, `rollSeed`, `number`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
