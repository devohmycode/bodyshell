# Chat message

A turn of a conversation: who it is from sets its side, a bubble or plain text holds what was said, with an avatar, a name and time, and a footer around it. With `typing`, three dots stand in for the content while a reply is awaited. After the Message and the Message Bubble of beUI (MIT).

- **Module:** `agents` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/chat-message`, or `npx create-bodyshell add chat-message` in a project made by create-bodyshell
- **Import:** `import ChatMessage from '@/components/ui/bodyshell/ChatMessage.vue'`

## Example

```vue
<ChatMessage from="user" variant="solid" :time="t('gallery.agents.messages.askedAt')">
  {{ t('gallery.agents.messages.question') }}
</ChatMessage>
<ChatMessage
  from="assistant"
  variant="soft"
  :name="t('gallery.agents.messages.assistant')"
  :time="t('gallery.agents.messages.answeredAt')"
>
  {{ t('gallery.agents.messages.answer') }}
</ChatMessage>
<ChatMessage from="assistant" variant="outline">
  {{ t('gallery.agents.messages.outline') }}
</ChatMessage>
<ChatMessage from="assistant" variant="danger">
  {{ t('gallery.agents.messages.error') }}
</ChatMessage>
<ChatMessage from="assistant" variant="soft" typing />
```

From [`templates/vue/src/pages/gallery/GalleryAgents.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryAgents.vue#L279), where it builds and runs; the names it uses without defining them come from that page.

## ChatMessage

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `from` | `'user' \| 'assistant' \| 'system'` | required | Who speaks: the reader's turns sit on the right. |
| `variant` | `'solid' \| 'soft' \| 'outline' \| 'plain' \| 'danger'` |  | How the content is set: by default a tinted bubble for the reader, plain text for the assistant. |
| `name` | `string` |  |  |
| `time` | `string` |  |  |
| `typing` | `boolean` |  | Shows three dots in place of the content, while the reply is awaited. |
| `animateIn` | `boolean` |  | Lets the message rise into place when it appears. |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `avatar` |  |  |
| `default` |  |  |
| `footer` |  |  |

## Texts

It reads the vue-i18n keys `agents.chat.typing`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
