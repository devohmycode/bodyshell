# Progress bar

How far something is: a bar that fills from side to side, or runs on without end while the amount is unknown (`modelValue` null). After the catalogue of SIGMA-UI (MIT).

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/progress-bar`, or `npx create-bodyshell add progress-bar` in a project made by create-bodyshell
- **Import:** `import ProgressBar from '@/components/ui/bodyshell/ProgressBar.vue'`

## Example

```vue
<ProgressBar :model-value="progress" :label="t('gallery.display.waiting.progressLabel')" />
<ProgressBar :model-value="null" :label="t('gallery.display.waiting.unknown')" />
```

From [`templates/vue/src/pages/gallery/GalleryDisplay.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryDisplay.vue#L192), where it builds and runs; the names it uses without defining them come from that page.

## ProgressBar

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `modelValue` | `number \| null` | required | From 0 to `max`; `null` while the amount is not known. |
| `max` | `number` | `100` |  |
| `label` | `string` | required |  |
