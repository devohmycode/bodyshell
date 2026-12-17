# Message scroller

The transcript's box: it stays at the latest turn while an answer streams, lets go as soon as the reader scrolls up, and offers a button back to the end. After the Message Scroller of beUI (MIT).

- **Module:** `agents` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/message-scroller`, or `npx create-bodyshell add message-scroller` in a project made by create-bodyshell
- **Import:** `import MessageScroller from '@/components/ui/bodyshell/MessageScroller.vue'`

## Example

```vue
<MessageScroller
  class="demo-chat__thread"
  :announcement="live?.id ? t(`gallery.agents.milestones.${live.stoppedAt ? 'stopped' : live.stage}`) : ''"
>
  <template v-for="turn in turns" :key="turn.id">
    <ChatMessage
      :id="messageId(turn.id)"
      from="user"
      tabindex="-1"
      class="demo-question"
      :animate-in="turn.seconds === undefined"
    >
      {{ turn.question ?? t('gallery.agents.question') }}
    </ChatMessage>
    <ChatMessage from="assistant" :animate-in="turn.seconds === undefined">
      <template #avatar>
        <span class="demo-avatar"><Sparkles :size="14" aria-hidden="true" /></span>
      </template>
      <div class="demo-turn">
        <ThinkingLoader
          variant="plain"
          :phases="phases"
          :interval="800"
          :done="turn.stage !== 'thinking'"
          :duration="turn.seconds"
        />
        <ToolCall
          v-if="turn.stage !== 'thinking' && turn.stoppedAt !== 'thinking'"
          name="search_files"
          :summary="t('gallery.agents.toolSummary', { query: '--accent', folder: 'src/styles' })"
          :status="turn.stage === 'tool' ? 'running' : turn.stoppedAt === 'tool' ? 'cancelled' : 'success'"
          :duration="turn.stage === 'tool' || turn.stoppedAt === 'tool' ? undefined : seconds(1.4)"
          :input="SEARCH"
          :output="turn.stage === 'tool' || turn.stoppedAt === 'tool' ? undefined : FOUND"
        >
          <template #icon>
            <Search :size="14" aria-hidden="true" />
          </template>
        </ToolCall>
        <ResponseStream
          v-if="turn.stage === 'streaming' || turn.stage === 'complete'"
          :text="answer.slice(0, turn.shown)"
          :status="turn.stage === 'streaming' ? 'streaming' : 'complete'"
        />
      </div>
      <template v-if="turn.stage === 'complete'" #footer>
        <MessageActions
          v-model:feedback="turn.feedback"
          :text="answer.slice(0, turn.shown)"
          regenerable
          :label="t('gallery.agents.answerActions')"
          @regenerate="retry(turn)"
        />
      </template>
    </ChatMessage>
  </template>
</MessageScroller>
```

From [`templates/vue/src/pages/gallery/GalleryAgents.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryAgents.vue#L318), where it builds and runs; the names it uses without defining them come from that page.

## MessageScroller

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` |  | Names the conversation for a screen reader. |
| `announcement` | `string` |  | Supply a short stage summary instead of announcing every transcript change. |
| `height` | `string` |  | Any CSS length; without it, the scroller fills its parent. |
| `followThreshold` | `number` | `56` | Distance to the bottom, in pixels, under which the view keeps following. |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `default` |  |  |

## Texts

It reads the vue-i18n keys `agents.scroller.label`, `agents.scroller.latest`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
