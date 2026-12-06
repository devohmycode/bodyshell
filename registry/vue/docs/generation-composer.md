# Generation composer

The bar that asks for a generation: the prompt, the mode, the model, the parameters and the Generate button with the cost before sending. It says why Generate is unavailable (empty or too long a prompt, a model that cannot be chosen, a balance too low), shows a refusal by moderation with the prompt kept, and can improve the prompt, to accept or undo. Changing the model adjusts the settings it takes and greys the others (shared/generation.ts).

- **Module:** `generate` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/generation-composer`, or `npx create-bodyshell add generation-composer` in a project made by create-bodyshell
- **Import:** `import GenerationComposer from '@/components/ui/bodyshell/GenerationComposer.vue'`
- **Brings along:** `button`, `number-field`, `popover`, `tooltip`, `generation-params`, `badge`, `model-picker`, `segmented-control`, `spinner`

## Example

```vue
<GenerationComposer
  v-model="settings"
  :models="MODELS"
  :improve="improve"
  :blocked="blocked"
  :balance="{ amount: 150, unit: 'credits' }"
  :busy="isSending(references, referenceMode)"
  @generate="generate"
/>
```

From [`templates/vue/src/pages/gallery/GalleryGenerate.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryGenerate.vue#L208), where it builds and runs; the names it uses without defining them come from that page.

## GenerationComposer

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `models` | `GenerationModel[]` | required |  |
| `improve` | `(prompt: string) => Promise<string>` | `undefined` | Rewrites a prompt, such as through a language model; without it, no Improve button. |
| `blocked` | `string \| null` | `null` | Why moderation refused the last request; the prompt stays to be edited. |
| `balance` | `{ amount: number, unit: string } \| null` | `null` | What the user has left to spend; Generate waits when the cost is higher. |
| `busy` | `boolean` | `false` | A request is being sent: Generate waits. |
| `modelValue` (`v-model`) | `GenerationSettings` | required |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `generate` | `request: GenerationRequest, model: GenerationModel` |  |
| `update:modelValue` | `value: GenerationSettings` |  |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `default` |  | What goes with the prompt, between it and the bar: the reference slots. |

## Texts

It reads the vue-i18n keys `generation.composer.accept`, `generation.composer.adjusted`, `generation.composer.after`, `generation.composer.before`, `generation.composer.blocked`, `generation.composer.cost`, `generation.composer.discard`, `generation.composer.generate`, `generation.composer.improve`, `generation.composer.improving`, `generation.composer.issues.…`, `generation.composer.length`, `generation.composer.mode`, `generation.composer.placeholder`, `generation.composer.prompt`, `generation.composer.shortcut`, `generation.composer.undo`, `generation.models.modes.…`, `generation.params.settings.…`, `generation.queue.credits`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
