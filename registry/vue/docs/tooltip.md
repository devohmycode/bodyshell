# Tooltip

A short hint beside what the pointer or the focus is on, on any of the four sides.

- **Module:** `core` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/tooltip`, or `npx create-bodyshell add tooltip` in a project made by create-bodyshell
- **Import:** `import AppTooltip from '@/components/ui/bodyshell/AppTooltip.vue'`

## Example

```vue
<AppTooltip :text="t('gallery.controls.buttons.more')">
  <AppButton size="icon" :aria-label="t('gallery.controls.buttons.more')">
    <Ellipsis :size="16" />
  </AppButton>
</AppTooltip>
```

From [`templates/vue/src/pages/gallery/GalleryControls.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryControls.vue#L144), where it builds and runs; the names it uses without defining them come from that page.

## AppTooltip

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `text` | `string` | required |  |
| `side` | `'top' \| 'right' \| 'bottom' \| 'left'` |  |  |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `default` |  |  |
