# Message actions

What can be done with an answer, in a quiet row under it: copy, try again, say whether it helped. After the Message Actions of affectUI and the Streaming Response of beUI (MIT).

- **Module:** `agents` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/message-actions`, or `npx create-bodyshell add message-actions` in a project made by create-bodyshell
- **Import:** `import { MessageActions, MessageAction, MessageCopyAction, MessageFeedback } from "@/components/ui/bodyshell/message-actions"`
- **Brings along:** `button`, `tooltip`

## Example

```tsx
<MessageActions label={texts.conversation.answerActions}>
  <MessageCopyAction text={answer} labels={copyLabels} />
  <MessageAction label={texts.conversation.regenerate} onClick={onRetry}>
    <RotateCwIcon />
  </MessageAction>
  <MessageFeedback value={feedback} onValueChange={setFeedback} labels={feedbackLabels} />
</MessageActions>
```

From [`templates/react/src/pages/gallery/AgentsGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/AgentsGallery.tsx#L217), where it builds and runs; the names it uses without defining them come from that page.

## MessageActions

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | required | Names the row for a screen reader. |

It also takes the props of `React.ComponentProps<"div">`.

## MessageAction

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | required |  |
| `pressed` | `boolean` |  | For an action that stays on, such as "helpful". |

It also takes the props of `Omit<React.ComponentProps<typeof Button>, "aria-label">` (from `./button.tsx`).

## MessageCopyAction

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `text` | `string` | required | What goes to the clipboard. |
| `labels` | `{ readonly copy: string; readonly copied: string; readonly copyFailed?: string }` | required |  |

## MessageFeedback

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `Feedback \| null` | required |  |
| `onValueChange` | `(value: Feedback \| null) => void` | required |  |
| `labels` | `{ readonly helpful: string; readonly notHelpful: string }` | required |  |

## Types

The same file exports them.

### Feedback

`"helpful" | "not-helpful"`

## Texts

Its `labels` property takes `copy`, `copied`, `copyFailed`, `helpful`, `notHelpful`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
