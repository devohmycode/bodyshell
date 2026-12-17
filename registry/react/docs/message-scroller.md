# Message scroller

The transcript's box: it stays at the latest turn while an answer streams, lets go as soon as the reader scrolls up, and offers a button back to the end. After the Message Scroller of beUI (MIT).

- **Module:** `agents` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/message-scroller`, or `npx create-bodyshell add message-scroller` in a project made by create-bodyshell
- **Import:** `import { MessageScroller } from "@/components/ui/bodyshell/message-scroller"`
- **Brings along:** `button`

## Example

```tsx
<MessageScroller
  labels={scrollerLabels}
  announcement={live?.id ? texts.conversation.milestones[live.stoppedAt ? "stopped" : live.stage] : ""}
  className="flex-1"
>
  {turns.map((turn) => (
    <div key={turn.id} className="flex flex-col gap-4">
      <Message
        id={messageId(turn.id)}
        from="user"
        tabIndex={-1}
        className="rounded-lg focus:ring-2 focus:ring-ring"
        animateIn={turn.seconds === undefined}
      >
        <MessageBody>
          <MessageContent>{turn.question ?? texts.conversation.question}</MessageContent>
        </MessageBody>
      </Message>
      <AssistantTurn
        turn={turn}
        onRetry={() =>
          setTurns((all) =>
            all.map((entry) =>
              entry.id === turn.id && entry.id === liveId
                ? { id: entry.id, question: entry.question, stage: "thinking", shown: 0 }
                : entry,
            ),
          )
        }
      />
    </div>
  ))}
</MessageScroller>
```

From [`templates/react/src/pages/gallery/AgentsGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/AgentsGallery.tsx#L299), where it builds and runs; the names it uses without defining them come from that page.

## MessageScroller

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `React.ReactNode` | required |  |
| `announcement` | `string` |  | Supply a short stage summary instead of announcing every transcript change. |
| `followThreshold` | `number` | `56` | How far from the end, in pixels, still counts as reading the end. |
| `labels` | `{ /** Names the transcript for a screen reader. */ readonly transcript: string; /** The b…` | required |  |
| `className` | `string` |  |  |
| `contentClassName` | `string` |  |  |

## Texts

Its `labels` property takes `transcript`, `latest`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
