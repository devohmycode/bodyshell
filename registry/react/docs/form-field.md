# Form field

A field of a form: its label or legend, "(optional)" when it may stay empty, a description, and what is wrong with its answer. The description and the error are tied to the field by `aria-describedby`, the error by `aria-invalid` too. A text or a number in a field; several lines in a text area; choices, one or several, as radio buttons or boxes, with a text of the reader's own when the form takes one.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/form-field`, or `npx create-bodyshell add form-field` in a project made by create-bodyshell
- **Import:** `import { TextField, TextAreaField, ChoiceField } from "@/components/ui/bodyshell/form-field"`
- **Brings along:** `input`, `textarea`

## Example

```tsx
<TextField
  label="Project name"
  description="At least three characters."
  error={tooShort ? "This name is too short." : undefined}
  value={name}
  onChange={(event) => setName(event.target.value)}
  placeholder="Bodyshell"
  labels={fieldLabels}
/>
<TextField
  label="Repository address"
  optional
  placeholder="https://example.com/repo.git"
  labels={fieldLabels}
/>
<TextField label="Project ID" value="prj-2041" disabled readOnly labels={fieldLabels} />
```

From [`templates/react/src/pages/ComponentsPage.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/ComponentsPage.tsx#L174), where it builds and runs; the names it uses without defining them come from that page.

## Example 2

```tsx
<ChoiceField
  legend="Plan"
  options={[
    { id: "solo", label: "Solo", description: "One seat.", checked: plan === "solo" },
    {
      id: "team",
      label: "Team",
      description: "Up to ten seats.",
      checked: plan === "team",
    },
  ]}
  onChoose={setPlan}
  labels={fieldLabels}
/>
```

From [`templates/react/src/pages/ComponentsPage.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/ComponentsPage.tsx#L233), where it builds and runs; the names it uses without defining them come from that page.

## TextField

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `description` | `string \| undefined` |  |  |
| `error` | `string \| undefined` |  | What is wrong with the answer, in the reader's language. |
| `label` | `string` | required |  |
| `optional` | `boolean` | `false` |  |
| `size` | `"xs" \| "sm"` | `"sm"` |  |
| `labels` | `FieldLabels` | required |  |

It also takes the props of `Omit<ComponentProps<typeof Input>, "id" | "size" | "aria-invalid" | "aria-describedby">` (from `react`).

## TextAreaField

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `description` | `string \| undefined` |  |  |
| `error` | `string \| undefined` |  | What is wrong with the answer, in the reader's language. |
| `label` | `string` | required |  |
| `optional` | `boolean` | `false` |  |
| `labels` | `FieldLabels` | required |  |

It also takes the props of `Omit<ComponentProps<typeof Textarea>, "id" | "aria-invalid" | "aria-describedby">` (from `react`).

## ChoiceField

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `description` | `string \| undefined` |  |  |
| `error` | `string \| undefined` |  | What is wrong with the answer, in the reader's language. |
| `legend` | `string` | required |  |
| `optional` | `boolean` | `false` |  |
| `options` | `ReadonlyArray<ChoiceOption>` | required |  |
| `multiple` | `boolean` | `false` |  |
| `disabled` | `boolean` | `false` |  |
| `onChoose` | `(id: string) => void` | required | An option was ticked or unticked. |
| `labels` | `FieldLabels` | required |  |
| `children` | `ReactNode` |  |  |

## Types

The same file exports them.

### FieldLabels

| Field | Type | Description |
| --- | --- | --- |
| `optional` | `string` | After the label of a field that may stay empty. |

### ChoiceOption

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` |  |
| `label` | `string` |  |
| `description?` | `string \| undefined` |  |
| `checked` | `boolean` |  |

## Texts

Its `labels` property takes `optional`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
