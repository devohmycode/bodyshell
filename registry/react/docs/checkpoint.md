# Checkpoint

A point of the conversation that can be gone back to: a line across the thread with a bookmark, what the point holds, and a button that restores the work as it stood there. After the Checkpoint of AI Elements (Apache-2.0) and the Checkpoints of assistant-ui (MIT).

- **Module:** `agents` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/checkpoint`, or `npx create-bodyshell add checkpoint` in a project made by create-bodyshell
- **Import:** `import { Checkpoint } from "@/components/ui/bodyshell/checkpoint"`
- **Brings along:** `button`

## Example

```tsx
<Checkpoint
  label={texts.checkpoint}
  detail={texts.checkpointDetail}
  restoring={restoring}
  onRestore={() => setRestoring(true)}
  labels={checkpointLabels}
/>
```

From [`templates/react/src/pages/gallery/AgentsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/AgentsMore.tsx#L230), where it builds and runs; the names it uses without defining them come from that page.

## Checkpoint

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | required | What the point is: "Point de reprise". |
| `detail` | `string` |  | The quiet rest of the line: an hour, a count of files. |
| `onRestore` | `() => void` |  | Without it, the line only marks the point. |
| `restoring` | `boolean` | `false` | True while the restoring is under way. |
| `labels` | `{ readonly restore: string; readonly restoring: string }` | required |  |
| `className` | `string` |  |  |

## Texts

Its `labels` property takes `restore`, `restoring`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
