# Combobox

A field that picks one option from a list: a labelled box where typing filters the choices, a button that shows them all, a check on the option chosen, and a line when nothing matches. After the ComboBox of the Bodyshell Vue template, on Base UI.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/combobox`, or `npx create-bodyshell add combobox` in a project made by create-bodyshell
- **Import:** `import { Combobox } from "@/components/ui/bodyshell/combobox"`

## Example

```tsx
<Combobox
  label={texts.language}
  options={languages}
  value={language}
  onValueChange={setLanguage}
  labels={t.ui.combo}
/>
```

From [`templates/react/src/pages/gallery/ControlsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/ControlsMore.tsx#L211), where it builds and runs; the names it uses without defining them come from that page.

## Combobox

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `options` | `ReadonlyArray<ComboOption>` | required |  |
| `value` | `string \| undefined` | required | The value of the option chosen. |
| `onValueChange` | `(value: string \| undefined) => void` | required |  |
| `label` | `string` | required |  |
| `placeholder` | `string` |  | In place of the placeholder of `labels`. |
| `emptyText` | `string` |  | In place of the empty line of `labels`. |
| `disabled` | `boolean` | `false` |  |
| `labels` | `ComboboxLabels` | required |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### ComboOption

| Field | Type | Description |
| --- | --- | --- |
| `value` | `string` |  |
| `label` | `string` |  |
| `disabled?` | `boolean` |  |

### ComboboxLabels

| Field | Type | Description |
| --- | --- | --- |
| `placeholder` | `string` |  |
| `empty` | `string` | Shown when nothing matches what was typed. |
| `showChoices` | `string` | Names the button that shows every choice. |

## Texts

Its `labels` property takes `placeholder`, `empty`, `showChoices`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
