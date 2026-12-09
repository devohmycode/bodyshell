# Stepper

The steps of a task in order: numbered markers joined by lines, each with a title and a line of detail, and a check on the steps done. Horizontal or vertical; by default one cannot jump past the next step. After the catalogue of SIGMA-UI (MIT).

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/stepper`, or `npx create-bodyshell add stepper` in a project made by create-bodyshell
- **Import:** `import AppStepper from '@/components/ui/bodyshell/AppStepper.vue'`

## Example

```vue
<AppStepper v-model="step" :steps="steps" :label="t('gallery.navigation.steps.label')" />
```

From [`templates/vue/src/pages/gallery/GalleryNavigation.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryNavigation.vue#L155), where it builds and runs; the names it uses without defining them come from that page.

## AppStepper

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `steps` | `StepEntry[]` | required |  |
| `label` | `string` | required |  |
| `linear` | `boolean` | `true` | Steps are taken in order: one cannot jump past the next one. |
| `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` |  |
| `modelValue` (`v-model`) | `number` | required | The step in progress, counted from 1. |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: number` |  |

## Types

The same file exports them.

### StepEntry

| Field | Type | Description |
| --- | --- | --- |
| `title` | `string` |  |
| `description?` | `string` |  |

## Texts

It reads the vue-i18n keys `controls.stepper.announce`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
