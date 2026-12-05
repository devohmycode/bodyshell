# Message

A turn of a conversation: who it is from sets its side, a bubble or plain text holds what was said, with an avatar, a header and a footer around it. After the Message and Message Bubble of beUI (MIT), in CSS.

- **Module:** `agents` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/message`, or `npx create-bodyshell add message` in a project made by create-bodyshell
- **Import:** `import { Message, MessageAvatar, MessageBody, MessageHeader, MessageContent, MessageFooter, MessageTyping } from "@/components/ui/bodyshell/message"`

## Example

```tsx
<Message from="user">
  <MessageBody>
    <MessageContent variant="solid">Can you sum up this morning's meeting?</MessageContent>
    <MessageFooter>10:41</MessageFooter>
  </MessageBody>
</Message>
<Message from="assistant">
  <MessageAvatar>
    <Avatar size="sm">
      <AvatarFallback>AT</AvatarFallback>
    </Avatar>
  </MessageAvatar>
  <MessageBody>
    <MessageHeader>
      <strong>Bodyshell</strong>
      <span>10:42</span>
    </MessageHeader>
    <MessageContent>Three decisions: the dark theme ships on Monday, the sidebar keeps its width, and the veil stays off by default.</MessageContent>
    <MessageContent variant="outline">A bordered bubble, for a note or a quote.</MessageContent>
    <MessageContent variant="destructive">The answer could not be generated. Try again in a moment.</MessageContent>
  </MessageBody>
</Message>
```

From [`templates/react/src/pages/gallery/AgentsGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/AgentsGallery.tsx#L291), where it builds and runs; the names it uses without defining them come from that page.

## Message

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `from` | `MessageFrom` | required | Whose turn it is: the user's stands at the end of the line. |
| `animateIn` | `boolean` | `false` | Rises into place when it appears; for a turn that just arrived. |

It also takes the props of `React.ComponentProps<"div">`.

## MessageAvatar

It takes the props of `React.ComponentProps<"div">`.

## MessageBody

It takes the props of `React.ComponentProps<"div">`.

## MessageHeader

It takes the props of `React.ComponentProps<"div">`.

## MessageContent

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `"solid" \| "soft" \| "outline" \| "plain" \| "destructive"` | `"soft"` |  |

It also takes the props of `React.ComponentProps<"div">`.

## MessageFooter

It takes the props of `React.ComponentProps<"div">`.

## MessageTyping

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `labels` | `{ readonly typing: string }` | required |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### MessageFrom

`"user" | "assistant"`

## Texts

Its `labels` property takes `typing`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
