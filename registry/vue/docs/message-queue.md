# Message queue

The messages typed while a reply was still being written, waiting in the order they will be sent: each can be sent at once, taken back into the input or dropped. The list folds under its title and is not drawn when empty. After the Message queue of assistant-ui (MIT) and the Queue of AI Elements and AI Elements Vue (Apache 2.0).

- **Module:** `agents` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/message-queue`, or `npx create-bodyshell add message-queue` in a project made by create-bodyshell
- **Import:** `import MessageQueue from '@/components/ui/bodyshell/MessageQueue.vue'`

## Example

```vue
<MessageQueue
  class="demo-narrow"
  :items="queue"
  sendable
  editable
  @send-now="drop"
  @edit="drop"
  @remove="drop"
/>
```

From [`templates/vue/src/pages/gallery/GalleryAgentsMore.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryAgentsMore.vue#L321), where it builds and runs; the names it uses without defining them come from that page.

## MessageQueue

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `QueuedMessage[]` | required | The messages waiting, in the order they will be sent. |
| `sendable` | `boolean` |  | Shows a button to send a message without waiting for its turn. |
| `editable` | `boolean` |  | Shows a button to take a message back into the input. |
| `open` (`v-model:open`) | `boolean` | `true` |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `sendNow` | `id: string` |  |
| `edit` | `id: string` |  |
| `remove` | `id: string` |  |
| `update:open` | `value: boolean` |  |

## Types

The same file exports them.

### QueuedMessage

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` |  |
| `text` | `string` |  |
| `attachments?` | `number` | How many files go with the message. |

## Texts

It reads the vue-i18n keys `agents.queue.attachments`, `agents.queue.edit`, `agents.queue.remove`, `agents.queue.sendNow`, `agents.queue.title`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
