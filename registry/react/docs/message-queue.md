# Message queue

The messages typed while a reply was still being written: they wait in a stack over the input, in the order they will be sent, and each can be sent at once, taken back into the input or dropped. After the Message queue of assistant-ui (MIT) and the Queue of AI Elements (Apache-2.0).

- **Module:** `agents` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/message-queue`, or `npx create-bodyshell add message-queue` in a project made by create-bodyshell
- **Import:** `import { MessageQueue } from "@/components/ui/bodyshell/message-queue"`
- **Brings along:** `button`, `collapsible`

## Example

```tsx
<MessageQueue
  items={queue}
  onSendNow={(id) => setQueue((all) => all.filter((item) => item.id !== id))}
  onEdit={(id) => setQueue((all) => all.filter((item) => item.id !== id))}
  onRemove={(id) => setQueue((all) => all.filter((item) => item.id !== id))}
  labels={queueLabels}
  className="max-w-md"
/>
```

From [`templates/react/src/pages/gallery/AgentsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/AgentsMore.tsx#L130), where it builds and runs; the names it uses without defining them come from that page.

## MessageQueue

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `ReadonlyArray<QueuedMessage>` | required |  |
| `onSendNow` | `(id: string) => void` |  | Sends a message without waiting for its turn; without it, no button. |
| `onEdit` | `(id: string) => void` |  | Takes a message back into the input; without it, no button. |
| `onRemove` | `(id: string) => void` | required |  |
| `defaultOpen` | `boolean` | `true` |  |
| `labels` | `MessageQueueLabels` | required |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### MessageQueueLabels

| Field | Type | Description |
| --- | --- | --- |
| `title` | `(count: number) => string` | The stack's title: "2 messages en attente". |
| `sendNow` | `string` |  |
| `edit` | `string` |  |
| `remove` | `string` |  |
| `attachments` | `(count: number) => string` | The files of a message: "2 attachments". |

### QueuedMessage

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` |  |
| `text` | `string` |  |
| `attachments?` | `number` | How many files go with the message. |

## Texts

Its `labels` property takes `title`, `sendNow`, `edit`, `remove`, `attachments`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
