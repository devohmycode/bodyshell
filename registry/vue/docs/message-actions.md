# Message actions

What can be done with an answer, in a quiet row under it: copy, ask again, and say whether it helped with a thumb up or down. Each shows only when it is wanted, and more buttons can be added. After the Message Actions of affectUI (MIT).

- **Module:** `agents` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/message-actions`, or `npx create-bodyshell add message-actions` in a project made by create-bodyshell
- **Import:** `import MessageActions from '@/components/ui/bodyshell/MessageActions.vue'`

## Example

```vue
<MessageActions
  v-model:feedback="turn.feedback"
  :text="answer.slice(0, turn.shown)"
  regenerable
  :label="t('gallery.agents.answerActions')"
  @regenerate="retry(turn)"
/>
```

From [`templates/vue/src/pages/gallery/GalleryAgents.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryAgents.vue#L367), where it builds and runs; the names it uses without defining them come from that page.

## MessageActions

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `text` | `string` |  | What the copy button copies; without it, no copy button. |
| `regenerable` | `boolean` |  | Shows the "ask again" button. |
| `label` | `string` |  | Names the group for a screen reader. |
| `feedback` (`v-model:feedback`) | `Feedback \| undefined` |  | The reader's opinion; leave the model out to hide the two thumbs. |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `regenerate` |  |  |
| `update:feedback` | `value: Feedback \| undefined` |  |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `default` |  | More buttons, with the `icon-btn` class. |

## Types

The same file exports them.

### Feedback

`'helpful' | 'not-helpful' | null`

## Texts

It reads the vue-i18n keys `agents.messageActions.helpful`, `agents.messageActions.label`, `agents.messageActions.retry`, `agents.messageActions.unhelpful`, `common.copied`, `common.copy`, `common.copyFailed`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
