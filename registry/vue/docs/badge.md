# Badge

A small label for a status or a count, in six tones: neutral, accent, outline, success, warning, danger. After the catalogue of SIGMA-UI (MIT).

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/badge`, or `npx create-bodyshell add badge` in a project made by create-bodyshell
- **Import:** `import AppBadge from '@/components/ui/bodyshell/AppBadge.vue'`

## Example

```vue
<AppBadge>{{ t('gallery.display.badges.neutral') }}</AppBadge>
<AppBadge variant="accent">{{ t('gallery.display.badges.accent') }}</AppBadge>
<AppBadge variant="outline">{{ t('gallery.display.badges.outline') }}</AppBadge>
<AppBadge variant="success">
  <Check /> {{ t('gallery.display.badges.published') }}
</AppBadge>
<AppBadge variant="warning">{{ t('gallery.display.badges.draft') }}</AppBadge>
<AppBadge variant="danger">{{ t('gallery.display.badges.rejected') }}</AppBadge>
```

From [`templates/vue/src/pages/gallery/GalleryDisplay.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryDisplay.vue#L125), where it builds and runs; the names it uses without defining them come from that page.

## AppBadge

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `'neutral' \| 'accent' \| 'outline' \| 'success' \| 'warning' \| 'danger'` | `'neutral'` |  |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `default` |  |  |
