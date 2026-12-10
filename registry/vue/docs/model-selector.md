# Model selector

Two controls side by side: a model picker, in a list that a field filters and groups by provider, and a picker for how hard the model thinks (only with `efforts`). Each model can carry a few words of description and a tag. After the Model selector and Reasoning effort of assistant-ui (MIT) and the Model Selector of AI Elements and AI Elements Vue (Apache 2.0).

- **Module:** `agents` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/model-selector`, or `npx create-bodyshell add model-selector` in a project made by create-bodyshell
- **Import:** `import ModelSelector from '@/components/ui/bodyshell/ModelSelector.vue'`
- **Brings along:** `provider-icon`

## Example

```vue
<ModelSelector v-model="model" v-model:effort="effort" :models="models" :efforts="efforts" />
```

From [`templates/vue/src/pages/gallery/GalleryAgentsMore.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryAgentsMore.vue#L321), where it builds and runs; the names it uses without defining them come from that page.

## ModelSelector

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `models` | `ModelOption[]` | required |  |
| `efforts` | `EffortOption[]` |  | The levels of the second control; without them, the model alone. |
| `disabled` | `boolean` |  |  |
| `label` | `string` |  | What the first control chooses. |
| `effortLabel` | `string` |  | What the second control chooses. |
| `placeholder` | `string` |  |  |
| `emptyText` | `string` |  | Shown when no model matches what was typed. |
| `modelValue` (`v-model`) | `string` | required | The id of the model in use. |
| `effort` (`v-model:effort`) | `string` |  | The id of the level in use. |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string` |  |
| `update:effort` | `value: string` |  |

## Types

The same file exports them.

### ModelOption

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` |  |
| `label` | `string` |  |
| `provider` | `string` | The provider's id in `shared/providers.ts`; the models are grouped by it. |
| `description?` | `string` | A few words under the name: what the model is good at. |
| `tag?` | `string` | A short tag at the end of the line: "New", "200K". |

### EffortOption

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` |  |
| `label` | `string` |  |

## Texts

It reads the vue-i18n keys `agents.model.effort`, `agents.model.empty`, `agents.model.label`, `agents.model.search`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
