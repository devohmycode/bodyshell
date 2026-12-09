# Reasoning

The model's reasoning, folded under one line. While the reasoning streams the block is open and its title shimmers; once it ends the title says how long it took and the block folds by itself, unless the reader has opened or shut it. After the Reasoning of AI Elements (Apache-2.0) and of assistant-ui (MIT), on this folder's collapsible.

- **Module:** `agents` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/reasoning`, or `npx create-bodyshell add reasoning` in a project made by create-bodyshell
- **Import:** `import { Reasoning } from "@/components/ui/bodyshell/reasoning"`
- **Brings along:** `collapsible`, `thinking-loader`

## Example

```tsx
<Reasoning streaming={streaming} labels={reasoningLabels}>
  {thoughts.slice(0, written)}
</Reasoning>
```

From [`templates/react/src/pages/gallery/AgentsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/AgentsMore.tsx#L202), where it builds and runs; the names it uses without defining them come from that page.

## Reasoning

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `streaming` | `boolean` | `false` | True while the reasoning is still being written. |
| `duration` | `number` |  | The seconds it took; without it, the block times the stream itself. |
| `defaultOpen` | `boolean` | `false` |  |
| `autoClose` | `boolean` | `true` | Folds the block a moment after the stream ends. |
| `onOpenChange` | `(open: boolean) => void` |  |  |
| `labels` | `ReasoningLabels` | required |  |
| `className` | `string` |  |  |
| `children` | `React.ReactNode` | required | The reasoning's text. |

## Types

The same file exports them.

### ReasoningLabels

| Field | Type | Description |
| --- | --- | --- |
| `thinking` | `string` | The title while the reasoning streams: "Thinking". |
| `done` | `(seconds: number \| undefined) => string` | The title afterwards, with the seconds it took when they are known. |

## Texts

Its `labels` property takes `thinking`, `done`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
