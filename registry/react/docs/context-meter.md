# Context meter

How full the model's context is: a small ring and a percentage, which open onto what fills it, part by part, and a button to compact it. The ring warns as the limit nears. After the Context Meter of beUI (MIT), on this folder's popover.

- **Module:** `agents` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/context-meter`, or `npx create-bodyshell add context-meter` in a project made by create-bodyshell
- **Import:** `import { ContextMeter } from "@/components/ui/bodyshell/context-meter"`
- **Brings along:** `button`, `popover`, `progress`, `spinner`

## Example

```tsx
<ContextMeter
  segments={segments}
  limit={200_000}
  onCompact={() => setCompacting(true)}
  compacting={compacting}
  labels={contextLabels}
/>
<ContextMeter segments={segments} limit={100_000} labels={contextLabels} />
<ContextMeter segments={segments} limit={90_000} labels={contextLabels} />
```

From [`templates/react/src/pages/gallery/AgentsGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/AgentsGallery.tsx#L651), where it builds and runs; the names it uses without defining them come from that page.

## ContextMeter

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `segments` | `ReadonlyArray<ContextSegment>` | required | What fills the context, part by part. |
| `limit` | `number` | required | The context's size, in tokens. |
| `warnAt` | `number` | `0.8` | Shares of the limit from which the ring warns, then alarms. |
| `dangerAt` | `number` | `0.95` |  |
| `onCompact` | `() => void` |  | Without it, there is no button to compact. |
| `compacting` | `boolean` | `false` |  |
| `formatTokens` | `(tokens: number) => string` | `(tokens) => compact.format(tokens)` |  |
| `labels` | `{ readonly title: string; /** The button's name: "Context 62 % full". */ readonly used: (…` | required |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### ContextSegment

| Field | Type | Description |
| --- | --- | --- |
| `key` | `string` |  |
| `label` | `string` |  |
| `tokens` | `number` |  |

## Texts

Its `labels` property takes `title`, `used`, `free`, `compact`, `compacting`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
