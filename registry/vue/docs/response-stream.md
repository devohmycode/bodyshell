# Response stream

An answer as it arrives: the text so far, the newest words fading in and a caret at the end while it streams. It is marked busy to a screen reader until it is complete. After the Streaming Response of beUI (MIT).

- **Module:** `agents` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/response-stream`, or `npx create-bodyshell add response-stream` in a project made by create-bodyshell
- **Import:** `import ResponseStream from '@/components/ui/bodyshell/ResponseStream.vue'`

## Example

```vue
<ResponseStream
  v-if="turn.stage === 'streaming' || turn.stage === 'complete'"
  :text="answer.slice(0, turn.shown)"
  :status="turn.stage === 'streaming' ? 'streaming' : 'complete'"
/>
```

From [`templates/vue/src/pages/gallery/GalleryAgents.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryAgents.vue#L218), where it builds and runs; the names it uses without defining them come from that page.

## ResponseStream

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `text` | `string` | required | The reply so far; it grows as the tokens arrive. |
| `status` | `'streaming' \| 'complete' \| 'error'` | `'streaming'` |  |
