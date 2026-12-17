# Reply session

A simulated continuation from a saved tool result, with one queue for both replies.

- **Module:** `agents` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/reply-session`, or `npx create-bodyshell add reply-session` in a project made by create-bodyshell
- **Import:** `import { ReplySession } from "@/components/ui/bodyshell/reply-session"`
- **Brings along:** `button`, `checkpoint`, `message-branches`, `collapsible`, `message-queue`, `response-stream`

## Example

```tsx
<ReplySession
  key={session}
  checkpoint={{
    callId: "edit-theme",
    result: reply.result,
    original: [reply.a, reply.b, reply.c],
    alternative: [reply.d, reply.e, reply.f],
  }}
  messages={queueOf(t.gallery.agentsDemo.composer.queue)}
  labels={{ ...t.ui.replySession, checkpoint: checkpointLabels, branches: branchLabels, queue: t.ui.queue }}
/>
```

From [`templates/react/src/pages/gallery/AgentsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/AgentsMore.tsx#L223), where it builds and runs; the names it uses without defining them come from that page.

## ReplySession

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `checkpoint` | `ReplyCheckpoint` | required | Mount a fresh session for a different checkpoint. Each text fragment is one step. |
| `messages` | `readonly QueuedMessage[]` | required | One entry per message ID. The initial order determines the delivery order. |
| `labels` | `{ readonly checkpoint: ComponentProps<typeof Checkpoint>["labels"]; readonly queue: Compo…` | required |  |

## Texts

Its `labels` property takes `checkpoint`, `queue`, `branches`, `saved`, `original`, `alternative`, `resume`, `stop`, `compare`, `stopped`, `done`, `running`, `sent`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
