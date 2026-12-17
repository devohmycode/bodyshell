# Agent activity

What an agent did on the way to its answer, as one quiet log: thoughts, searches, files read, tools called. Its header shimmers while the agent works, then the log folds to one line such as "Thought for 4 s". After the Agent Activity of beUI (MIT), on this folder's collapsible.

- **Module:** `agents` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/agent-activity`, or `npx create-bodyshell add agent-activity` in a project made by create-bodyshell
- **Import:** `import { AgentActivity } from "@/components/ui/bodyshell/agent-activity"`
- **Brings along:** `collapsible`, `thinking-loader`

## Example

```tsx
<AgentActivity
  items={steps.slice(0, shown)}
  status={working ? "working" : "complete"}
  duration={5}
  labels={activityLabels}
/>
```

From [`templates/react/src/pages/gallery/AgentsGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/AgentsGallery.tsx#L484), where it builds and runs; the names it uses without defining them come from that page.

## AgentActivity

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `ReadonlyArray<ActivityItem>` | required |  |
| `status` | `"working" \| "complete"` | required |  |
| `duration` | `number` |  | Seconds the work took, for the folded line. |
| `open` | `boolean` |  |  |
| `defaultOpen` | `boolean` |  | Default: open while the agent works. |
| `onOpenChange` | `(open: boolean) => void` |  |  |
| `collapseOnComplete` | `boolean` | `true` | Folds the log when the work is done. |
| `maxHeight` | `number` | `208` | Height, in pixels, from which the log scrolls. |
| `toolbar` | `React.ReactNode` |  | Controls that remain in reach as the rows scroll. |
| `labels` | `{ readonly working: string; readonly done: (seconds: number \| undefined) => string; }` | required |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### ActivityItem

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` |  |
| `kind?` | `ActivityKind` | Picks the row's sign. Default: a thought. |
| `title` | `React.ReactNode` |  |
| `detail?` | `React.ReactNode` | A second, quiet line: a query, a file's path, a result. |

### ActivityKind

`"thought" | "search" | "read" | "tool" | "edit"`

## Texts

Its `labels` property takes `working`, `done`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
