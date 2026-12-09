# Rating control

A row of stars to rate with, five by default, by pointer or keyboard. Choosing the current rating again clears it (with `clearable`). After the catalogue of SIGMA-UI (MIT).

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/rating-control`, or `npx create-bodyshell add rating-control` in a project made by create-bodyshell
- **Import:** `import RatingControl from '@/components/ui/bodyshell/RatingControl.vue'`

## Example

```vue
<div class="setting-row">
  <span class="setting-row__label">{{ t('gallery.controls.choices.rating', { value: rating, max: 5 }) }}</span>
  <RatingControl v-model="rating" :label="t('gallery.controls.choices.ratingLabel')" clearable />
</div>
```

From [`templates/vue/src/pages/gallery/GalleryControls.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryControls.vue#L219), where it builds and runs; the names it uses without defining them come from that page.

## RatingControl

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | required |  |
| `max` | `number` | `5` | How many stars there are. |
| `clearable` | `boolean` |  | Choosing the current rating again clears it. |
| `disabled` | `boolean` |  |  |
| `modelValue` (`v-model`) | `number` | required |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: number` |  |

## Texts

It reads the vue-i18n keys `controls.rating.value`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
