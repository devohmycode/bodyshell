# Reply session

A simulated continuation from a saved tool result, with one queue for both replies.

- **Module:** `agents` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/reply-session`, or `npx create-bodyshell add reply-session` in a project made by create-bodyshell
- **Import:** `import ReplySession from '@/components/ui/bodyshell/ReplySession.vue'`
- **Brings along:** `button`, `checkpoint-mark`, `message-branches`, `message-queue`, `response-stream`

## Example

```vue
<ReplySession :key="session" :checkpoint="savedReply" :messages="waiting" />
```

From [`templates/vue/src/pages/gallery/GalleryAgentsMore.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryAgentsMore.vue#L390), where it builds and runs; the names it uses without defining them come from that page.

## ReplySession

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `checkpoint` | `ReplyCheckpoint` | required | Mount a fresh session for a different checkpoint. Each text fragment is one step. |
| `messages` | `readonly QueuedMessage[]` | required | One entry per message ID. The initial order determines the delivery order. |

## Texts

It reads the vue-i18n keys `agents.replySession.alternative`, `agents.replySession.compare`, `agents.replySession.done`, `agents.replySession.original`, `agents.replySession.resume`, `agents.replySession.running`, `agents.replySession.saved`, `agents.replySession.sent`, `agents.replySession.stop`, `agents.replySession.stopped`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
