# Empty state

What a list or a page shows while it has nothing in it: an icon, a title, a line of explanation and buttons to get started.

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/empty-state.json`, or `npx create-bodyshell add empty-state` in a project made by create-bodyshell
- **Import:** `import EmptyState from '$lib/components/ui/bodyshell/EmptyState.svelte'`

## Example

```svelte
<EmptyState
  title="No projects"
  description="Projects you create or open show up here."
  icon={FolderOpen}
>
  <AppButton variant="primary">
    <Plus size={15} /> New project
  </AppButton>
  <AppButton>Open…</AppButton>
</EmptyState>
```

From [`templates/svelte/src/pages/gallery/GalleryDisplay.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryDisplay.svelte#L238), where it builds and runs; the names it uses without defining them come from that page.

## EmptyState

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `string` | required |  |
| `description` | `string` |  |  |
| `icon` | `LucideIcon` |  |  |
| `children` | `Snippet` |  | Buttons under the text. |
