# Stepper

The steps of a task in order: numbered markers joined by lines, each with a title and a line of detail, and a check on the steps done. Horizontal or vertical; by default one cannot jump past the next step. A screen reader hears the step reached. After the AppStepper of the Bodyshell Vue template.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/stepper`, or `npx create-bodyshell add stepper` in a project made by create-bodyshell
- **Import:** `import { Stepper } from "@/components/ui/bodyshell/stepper"`

## Example

```tsx
<Stepper label={texts.setup} steps={steps} value={step} onValueChange={setStep} labels={t.ui.stepper} />
```

From [`templates/react/src/pages/gallery/ControlsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/ControlsMore.tsx#L249), where it builds and runs; the names it uses without defining them come from that page.

## Stepper

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `steps` | `ReadonlyArray<StepEntry>` | required |  |
| `value` | `number` | required | The step in progress, counted from 1. |
| `onValueChange` | `(value: number) => void` | required |  |
| `label` | `string` | required | Names the steps for a screen reader. |
| `linear` | `boolean` | `true` | Steps are taken in order: one cannot jump past the next one. |
| `orientation` | `"horizontal" \| "vertical"` | `"horizontal"` |  |
| `labels` | `StepperLabels` | required |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### StepEntry

| Field | Type | Description |
| --- | --- | --- |
| `title` | `string` |  |
| `description?` | `string` |  |

### StepperLabels

| Field | Type | Description |
| --- | --- | --- |
| `announce` | `(current: number, total: number) => string` | Said when the step changes. |

## Texts

Its `labels` property takes `announce`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
