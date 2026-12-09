# Generation params

The parameters of a generation in compact chips: aspect ratio, resolution, duration, number of outputs, seed and frame rate. Each chip opens its choices; the aspect ratios are drawn at their proportions, the seed has a lock and a die. What the model does not take is greyed, with the reason. The settings and the model come from shared/generation.ts.

- **Module:** `generate` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/generation-params`, or `npx create-bodyshell add generation-params` in a project made by create-bodyshell
- **Import:** `import GenerationParams from '@/components/ui/bodyshell/GenerationParams.vue'`
- **Brings along:** `button`, `number-field`, `popover`, `tooltip`

## Example

```vue
<GenerationParams :model="model" :settings="settings" @change="settings = { ...settings, ...$event }" />
```

From [`templates/vue/src/pages/gallery/GalleryGenerate.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryGenerate.vue#L330), where it builds and runs; the names it uses without defining them come from that page.

## GenerationParams

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `model` | `GenerationModel` | required |  |
| `settings` | `GenerationSettings` | required |  |
| `disabled` | `boolean` |  |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `change` | `change: Partial<GenerationSettings>` |  |

## Texts

It reads the vue-i18n keys `generation.params.fps`, `generation.params.lockSeed`, `generation.params.outputs`, `generation.params.params`, `generation.params.randomSeed`, `generation.params.rollSeed`, `generation.params.seconds`, `generation.params.seed`, `generation.params.settings.seed`, `generation.params.settings.…`, `generation.params.untaken`, `generation.params.valueUntaken`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
