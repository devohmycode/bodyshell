# Prompt input

Where a prompt is written: a field that grows with its text, a menu to add something (with `actions`), and a send button that becomes a stop button while an answer is on its way. Enter sends, Shift+Enter breaks the line. Slots hold attachments, a model choice, a meter. After the Prompt Input of beUI (MIT).

- **Module:** `agents` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/prompt-input`, or `npx create-bodyshell add prompt-input` in a project made by create-bodyshell
- **Import:** `import PromptInput from '@/components/ui/bodyshell/PromptInput.vue'`
- **Brings along:** `dropdown-menu`

## Example

```vue
<PromptInput
  v-model="draft"
  :placeholder="t('gallery.agents.placeholder')"
  :actions="actions"
  :loading="busy"
  @submit="ask"
  @stop="stop"
>
  <template #toolbar>
    <ContextMeter :segments="context" :limit="200_000" />
  </template>
</PromptInput>
```

From [`templates/vue/src/pages/gallery/GalleryAgents.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryAgents.vue#L260), where it builds and runs; the names it uses without defining them come from that page.

## PromptInput

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `placeholder` | `string` |  |  |
| `label` | `string` |  | What the field is, for a screen reader. |
| `loading` | `boolean` |  | True while a reply is being written: the send button becomes a stop button. |
| `disabled` | `boolean` |  |  |
| `actions` | `MenuItem[]` |  | What the "+" button offers: a file, an image, a search… |
| `minRows` | `number` | `2` |  |
| `maxRows` | `number` | `8` |  |
| `modelValue` (`v-model`) | `string` | `''` |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `submit` | `text: string` | The text to send, trimmed. The field is emptied. |
| `stop` |  |  |
| `action` | `id: string` |  |
| `update:modelValue` | `value: string` |  |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `attachments` |  |  |
| `tools` |  | Beside the "+": the model, the effort. |
| `toolbar` |  | Before the send button: a context meter, a counter. |

## Texts

It reads the vue-i18n keys `agents.prompt.add`, `agents.prompt.label`, `agents.prompt.placeholder`, `agents.prompt.send`, `agents.prompt.stop`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
