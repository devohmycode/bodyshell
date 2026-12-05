# Tags input

A field that turns what is typed into tags, each with a button to remove it. Enter or a comma adds a tag, leaving the field or pasting does too, and Backspace in the empty field removes the last one. A hint can sit under it, and `max` caps the number of tags. After the TagsInput of the Bodyshell Vue template.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/tags-input`, or `npx create-bodyshell add tags-input` in a project made by create-bodyshell
- **Import:** `import { TagsInput } from "@/components/ui/bodyshell/tags-input"`

## Example

```tsx
<TagsInput
  label="Topics"
  value={topics}
  onValueChange={setTopics}
  placeholder="Add a topic"
  hint="Enter or a comma adds one; five at most."
  max={5}
  labels={t.ui.tags}
/>
```

From [`templates/react/src/pages/gallery/ControlsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/ControlsMore.tsx#L171), where it builds and runs; the names it uses without defining them come from that page.

## TagsInput

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | required |  |
| `value` | `ReadonlyArray<string>` | required |  |
| `onValueChange` | `(value: string[]) => void` | required |  |
| `placeholder` | `string` |  |  |
| `hint` | `string` |  |  |
| `max` | `number` |  | The most tags that can be entered. |
| `disabled` | `boolean` | `false` |  |
| `labels` | `TagsInputLabels` | required |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### TagsInputLabels

| Field | Type | Description |
| --- | --- | --- |
| `remove` | `(tag: string) => string` | Names the button that removes a tag. |

## Texts

Its `labels` property takes `remove`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
