# Run activity

One activity log per run. Use the conversation, branch and run IDs as the key. Calls keep their own IDs, even when two tasks use the same tool at once.

- **Module:** `agents` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/run-activity`, or `npx create-bodyshell add run-activity` in a project made by create-bodyshell
- **Import:** `import { RunActivity } from "@/components/ui/bodyshell/run-activity"`
- **Brings along:** `collapsible`, `thinking-loader`, `agent-activity`, `button`, `tool-call`

## Example

```tsx
{turns.map(
  (turn) =>
    turn.stage !== "thinking" &&
    turn.stoppedAt !== "thinking" && (
      <RunActivity
        key={turn.id}
        title={texts.run.title(turn.id + 1)}
        {...(turn.stage === "tool" || turn.stoppedAt === "tool" ? {} : { duration: texts.seconds(1.4) })}
        status={turn.stage === "tool" ? "working" : "complete"}
        tasks={tasksFor(turn, texts)}
        labels={{ ...t.ui.runActivity, ...t.ui.toolCall, ...t.ui.toolError, ...t.ui.copy, result: texts.result }}
        onReturn={() => backToMessage(turn.id)}
      />
    ),
)}
```

From [`templates/react/src/pages/gallery/AgentsGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/AgentsGallery.tsx#L358), where it builds and runs; the names it uses without defining them come from that page.

## RunActivity

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `string` | required | A short, distinct run name. |
| `duration` | `string` |  | Elapsed time, not the sum of overlapping calls. |
| `status` | `"working" \| "complete"` | required |  |
| `tasks` | `readonly RunTask[]` | required |  |
| `labels` | `{ readonly errorsOnly: string; readonly noErrors: string; readonly parallel: string; read…` | required |  |
| `onReturn` | `() => void` | required | Restore focus to the message that started this run. |

## Types

The same file exports them.

### RunCall

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` |  |
| `name` | `string` |  |
| `target` | `string` |  |
| `status` | `ToolCallStatus` |  |
| `duration?` | `string` | Formatted in the reader's locale. |
| `result?` | `string` |  |
| `error?` | `string` |  |

### RunTask

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` |  |
| `title` | `string` |  |
| `kind` | `ActivityKind` |  |
| `parallel?` | `boolean` |  |
| `calls` | `readonly RunCall[]` |  |

## Texts

Its `labels` property takes `errorsOnly`, `noErrors`, `parallel`, `back`, `result`, `status`, `retry`, `copy`, `copied`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
