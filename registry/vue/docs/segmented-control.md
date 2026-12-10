# Segmented control

A strip of side-by-side choices where exactly one is on, to switch a view or a mode in place; unlike tabs, it holds no panels.

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/segmented-control`, or `npx create-bodyshell add segmented-control` in a project made by create-bodyshell
- **Import:** `import SegmentedControl from '@/components/ui/bodyshell/SegmentedControl.vue'`

## Example

```vue
<div class="setting-row">
  <span class="setting-row__label">{{ t('gallery.controls.choices.segmented') }}</span>
  <SegmentedControl v-model="layout" :options="layoutOptions" :label="t('gallery.controls.choices.layout')" />
</div>
```

From [`templates/vue/src/pages/gallery/GalleryControls.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryControls.vue#L175), where it builds and runs; the names it uses without defining them come from that page.

## SegmentedControl

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `options` | `{ value: string; label: string }[]` | required |  |
| `label` | `string` | required |  |
| `modelValue` (`v-model`) | `string` | required |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string` |  |
