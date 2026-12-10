# Model picker

The generation models of a catalogue, with what each one makes and its price: the modes, the longest output, the highest resolution. A deprecated model is marked; an unavailable one, or one that needs a paid plan, cannot be chosen. Only the models of a mode are listed when one is given. The catalogue comes from shared/generation.ts.

- **Module:** `generate` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/model-picker`, or `npx create-bodyshell add model-picker` in a project made by create-bodyshell
- **Import:** `import ModelPicker from '@/components/ui/bodyshell/ModelPicker.vue'`
- **Brings along:** `badge`

## Example

```vue
<ModelPicker :model-value="settings.modelId" :models="models" @update:model-value="pickModel" />
```

From [`templates/vue/src/pages/gallery/GalleryGenerate.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryGenerate.vue#L323), where it builds and runs; the names it uses without defining them come from that page.

## ModelPicker

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `models` | `GenerationModel[]` | required |  |
| `mode` | `GenerationMode` |  | Lists only the models of this mode. |
| `disabled` | `boolean` |  |  |
| `modelValue` (`v-model`) | `string` | required | The id of the model in use. |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string` |  |

## Texts

It reads the vue-i18n keys `generation.models.model`, `generation.models.modes.…`, `generation.models.status.…`, `generation.models.upTo`, `generation.queue.credits`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
