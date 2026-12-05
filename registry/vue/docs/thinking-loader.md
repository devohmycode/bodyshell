# Thinking loader

"The model is working", in one line: a dot and a label under a sweeping light, which walks through phases (Thinking, Searching, …) and settles on a check and the time it took. A pill or plain text. After the Thinking Loader of affectUI and the loading states of beUI (MIT).

- **Module:** `agents` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/thinking-loader`, or `npx create-bodyshell add thinking-loader` in a project made by create-bodyshell
- **Import:** `import ThinkingLoader from '@/components/ui/bodyshell/ThinkingLoader.vue'`

## Example

```vue
<ThinkingLoader :phases="PHASES" loop :done="thought" />
```

From [`templates/vue/src/pages/gallery/GalleryAgents.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryAgents.vue#L270), where it builds and runs; the names it uses without defining them come from that page.

## ThinkingLoader

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `phases` | `string[]` | required | What the agent does, step after step: "Thinking", "Reading the project"… |
| `interval` | `number` | `2200` | Milliseconds each phase stays on screen. |
| `loop` | `boolean` |  | Starts again from the first phase after the last one. |
| `done` | `boolean` |  | True once the work is over: the loader says how long it took. |
| `duration` | `number` |  | The seconds it took, when they are known. |
| `variant` | `'pill' \| 'plain'` | `'pill'` |  |

## Texts

It reads the vue-i18n keys `agents.thought.done`, `agents.thought.doneFor`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
