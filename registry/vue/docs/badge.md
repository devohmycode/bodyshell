# Badge

A small label for a status or a count, in six tones: neutral, accent, outline, success, warning, danger. After the catalogue of SIGMA-UI (MIT).

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/badge`, or `npx create-bodyshell add badge` in a project made by create-bodyshell
- **Import:** `import AppBadge from '@/components/ui/bodyshell/AppBadge.vue'`

## Example

```vue
<AppBadge>Neutral</AppBadge>
<AppBadge variant="accent">Accent</AppBadge>
<AppBadge variant="outline">Outline</AppBadge>
<AppBadge variant="success">
  <Check /> Published
</AppBadge>
<AppBadge variant="warning">Draft</AppBadge>
<AppBadge variant="danger">Rejected</AppBadge>
```

From [`templates/vue/src/pages/gallery/GalleryDisplay.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryDisplay.vue#L103), where it builds and runs; the names it uses without defining them come from that page.

## AppBadge

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `'neutral' \| 'accent' \| 'outline' \| 'success' \| 'warning' \| 'danger'` | `'neutral'` |  |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `default` |  |  |
