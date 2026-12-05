# Reasoning block

The model's reasoning, folded under one line that shimmers while it streams and then says how long it took. It opens as the stream starts and folds a moment after it ends, unless the reader has used it. After the Reasoning of assistant-ui (MIT) and of AI Elements and AI Elements Vue (Apache 2.0).

- **Module:** `agents` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/reasoning-block`, or `npx create-bodyshell add reasoning-block` in a project made by create-bodyshell
- **Import:** `import ReasoningBlock from '@/components/ui/bodyshell/ReasoningBlock.vue'`

## Example

```vue
<ReasoningBlock :streaming="thinking">{{ THOUGHTS.slice(0, thought) }}</ReasoningBlock>
```

From [`templates/vue/src/pages/gallery/GalleryAgentsMore.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryAgentsMore.vue#L317), where it builds and runs; the names it uses without defining them come from that page.

## ReasoningBlock

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `streaming` | `boolean` |  | True while the reasoning is still being written. |
| `duration` | `number` |  | The seconds it took; without it, the block times the stream itself. |
| `autoClose` | `boolean` | `true` | Folds the block a moment after the stream ends. |
| `open` (`v-model:open`) | `boolean` | `false` |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:open` | `value: boolean` |  |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `default` |  |  |

## Texts

It reads the vue-i18n keys `agents.thought.done`, `agents.thought.doneFor`, `agents.thought.working`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
