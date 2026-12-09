# Glass slider

A slider whose thumb is liquid glass: a small pill at rest that opens into a wide lens while held and stretches as it moves. Drag it, click the track to jump, or use the arrow keys (a native range input). Sizes and optics are the liquid-glass kit's (controls/glass: physics.ts, RangeSlider.tsx).

- **Module:** `glass` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/glass-slider`, or `npx create-bodyshell add glass-slider` in a project made by create-bodyshell
- **Import:** `import GlassSlider from '@/components/ui/bodyshell/GlassSlider.vue'`
- **Brings along:** `glass-stage`

## Example

```vue
<GlassStage class="glass-demo glass-demo--column">
  <div class="glass-backdrop" aria-hidden="true">
    <div
      class="glass-shape"
      style="
        top: 32px;
        left: 10%;
        width: 56px;
        height: 56px;
        border-radius: 12px;
        background: hsl(var(--danger));
        rotate: 12deg;
      "
    />
  </div>
  <GlassSlider v-model="brightness" :label="t('gallery.glassDemo.sliders.brightness')">
    <template #start><Moon aria-hidden="true" /></template>
    <template #end><Sun aria-hidden="true" /></template>
  </GlassSlider>
  <GlassSlider :label="t('gallery.glassDemo.sliders.volume')" :default-value="60" color="hsl(var(--success))" />
</GlassStage>
```

From [`templates/vue/src/pages/gallery/GalleryGlassDemos.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryGlassDemos.vue#L695), where it builds and runs; the names it uses without defining them come from that page.

## GlassSlider

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | required | What the slider sets, shown over it. |
| `modelValue` | `number` | `undefined` | The value, when the page holds it (v-model). |
| `defaultValue` | `number` | `undefined` | The value at first, when the slider holds it. |
| `min` | `number` | `0` |  |
| `max` | `number` | `100` |  |
| `step` | `number` | `1` |  |
| `color` | `string` | `'hsl(var(--accent))'` | The filled part's colour: a theme token by default (`hsl(var(--accent))`). |
| `id` | `string` | `undefined` |  |
| `disabled` | `boolean` | `false` |  |
| `ariaDescribedby` | `string` | `undefined` | Passed to the range input. |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: number` |  |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `start` |  | An icon before the track. |
| `end` |  | An icon after the track. |
