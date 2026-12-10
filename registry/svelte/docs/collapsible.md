# Collapsible

A title that opens or closes the content under it, on a click, Enter or Space; its arrow turns to show which.

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/collapsible.json`, or `npx create-bodyshell add collapsible` in a project made by create-bodyshell
- **Import:** `import AppCollapsible from '$lib/components/ui/bodyshell/AppCollapsible.svelte'`

## Example

```svelte
<AppCollapsible bind:open={detailsOpen} title={t('gallery.navigation.accordion.collapsible')}>
  {t('gallery.navigation.accordion.details')}
</AppCollapsible>
```

From [`templates/svelte/src/pages/gallery/GalleryNavigation.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryNavigation.svelte#L170), where it builds and runs; the names it uses without defining them come from that page.

## AppCollapsible

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `string` | required |  |
| `open` (`bind:open`) | `boolean` | `false` |  |
| `disabled` | `boolean` | `false` |  |
| `children` | `Snippet` |  |  |
