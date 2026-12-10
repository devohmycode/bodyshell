# Slider control

A slider to pick a number between two bounds, by steps: a track filled up to the thumb.

- **Module:** `core` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/slider-control`, or `npx create-bodyshell add slider-control` in a project made by create-bodyshell
- **Import:** `import SliderControl from '@/components/ui/bodyshell/SliderControl.vue'`

## Example

```vue
<div class="setting-row">
  <span class="setting-row__label">
    {{ t('gallery.controls.choices.slider', { value: n(volume / 100, 'percent') }) }}
  </span>
  <SliderControl v-model="volume" :min="0" :max="100" :step="1" :label="t('gallery.controls.choices.volume')" />
</div>
```

From [`templates/vue/src/pages/gallery/GalleryControls.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryControls.vue#L181), where it builds and runs; the names it uses without defining them come from that page.

## SliderControl

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `modelValue` | `number` | required |  |
| `min` | `number` | required |  |
| `max` | `number` | required |  |
| `step` | `number` | required |  |
| `label` | `string` | required |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: number` |  |
