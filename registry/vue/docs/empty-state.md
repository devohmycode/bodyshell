# Empty state

What a list, a search or a page says while it has nothing to show: an icon, a title, a line and what to do next. After the catalogue of SIGMA-UI (MIT).

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/empty-state`, or `npx create-bodyshell add empty-state` in a project made by create-bodyshell
- **Import:** `import EmptyState from '@/components/ui/bodyshell/EmptyState.vue'`

## Example

```vue
<EmptyState
  title="No projects"
  description="Projects you create or open show up here."
  :icon="FolderOpen"
>
  <AppButton variant="primary">
    <Plus :size="15" /> New project
  </AppButton>
  <AppButton>Open…</AppButton>
</EmptyState>
<EmptyState title="Empty box" :icon="Inbox" />
```

From [`templates/vue/src/pages/gallery/GalleryDisplay.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryDisplay.vue#L248), where it builds and runs; the names it uses without defining them come from that page.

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
