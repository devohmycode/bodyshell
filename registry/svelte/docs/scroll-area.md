# Scroll area

A box whose content scrolls past a height, with thin scrollbars drawn in the theme instead of the system's. With a `label`, the keyboard can reach it and scroll it with the arrow keys.

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/scroll-area.json`, or `npx create-bodyshell add scroll-area` in a project made by create-bodyshell
- **Import:** `import ScrollArea from '$lib/components/ui/bodyshell/ScrollArea.svelte'`

## Example

```svelte
<ScrollArea class="display__scroll" maxHeight="150px" label={t('gallery.display.scroll.label')}>
  <ul class="display__changes">
    {#each changes as change (change)}
      <li>{change}</li>
    {/each}
  </ul>
</ScrollArea>
```

From [`templates/svelte/src/pages/gallery/GalleryDisplay.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryDisplay.svelte#L312), where it builds and runs; the names it uses without defining them come from that page.

## ScrollArea

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `maxHeight` | `string` |  | Any CSS length; past it, the content scrolls. |
| `label` | `string` |  | Names the area for a screen reader, and lets the keyboard reach it to scroll. |
| `type` | `'hover' \| 'scroll' \| 'always' \| 'auto'` | `'hover'` | When the scrollbars show: on hover, while scrolling, or always. |
| `class` | `string` |  | Added to the area's own class (a border, a radius). |
| `children` | `Snippet` |  |  |
