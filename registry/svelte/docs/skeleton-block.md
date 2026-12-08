# Skeleton block

A pulsing grey block that holds the place of content while it loads (a line of text, a picture); hidden from screen readers.

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/skeleton-block.json`, or `npx create-bodyshell add skeleton-block` in a project made by create-bodyshell
- **Import:** `import SkeletonBlock from '$lib/components/ui/bodyshell/SkeletonBlock.svelte'`

## Example

```svelte
<div class="display__skeleton">
  <SkeletonBlock width="44px" height="44px" radius="50%" />
  <div class="gallery-stack display__lines">
    <SkeletonBlock width="40%" />
    <SkeletonBlock width="85%" />
  </div>
</div>
```

From [`templates/svelte/src/pages/gallery/GalleryDisplay.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryDisplay.svelte#L181), where it builds and runs; the names it uses without defining them come from that page.

## SkeletonBlock

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `width` | `string` |  | Any CSS length; the block fills its container without one. |
| `height` | `string` |  |  |
| `radius` | `string` |  |  |
