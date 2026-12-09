# Empty state

What a list, a search or a page says while it has nothing to show: an icon, a title, a line and what to do next. After the catalogue of SIGMA-UI (MIT).

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/empty-state`, or `npx create-bodyshell add empty-state` in a project made by create-bodyshell
- **Import:** `import EmptyState from '@/components/ui/bodyshell/EmptyState.vue'`

## Example

```vue
<EmptyState
  :title="t('gallery.display.empty.title')"
  :description="t('gallery.display.empty.description')"
  :icon="FolderOpen"
>
  <AppButton variant="primary">
    <Plus :size="15" /> {{ t('gallery.display.empty.create') }}
  </AppButton>
  <AppButton>{{ t('gallery.display.empty.open') }}</AppButton>
</EmptyState>
<EmptyState :title="t('gallery.display.empty.inbox')" :icon="Inbox" />
```

From [`templates/vue/src/pages/gallery/GalleryDisplay.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryDisplay.vue#L282), where it builds and runs; the names it uses without defining them come from that page.

## EmptyState

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `string` | required |  |
| `description` | `string` |  |  |
| `icon` | `Component` |  |  |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `default` |  |  |
