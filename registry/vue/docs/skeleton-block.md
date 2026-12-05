# Skeleton block

A grey shape where content will stand, pulsing while it loads: a block of any width, height and corner radius. After the catalogue of SIGMA-UI (MIT).

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/skeleton-block`, or `npx create-bodyshell add skeleton-block` in a project made by create-bodyshell
- **Import:** `import SkeletonBlock from '@/components/ui/bodyshell/SkeletonBlock.vue'`

## Example

```vue
<div class="display__skeleton">
  <SkeletonBlock width="44px" height="44px" radius="50%" />
  <div class="gallery-stack display__lines">
    <SkeletonBlock width="40%" />
    <SkeletonBlock width="85%" />
  </div>
</div>
```

From [`templates/vue/src/pages/gallery/GalleryDisplay.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryDisplay.vue#L166), where it builds and runs; the names it uses without defining them come from that page.

## SkeletonBlock

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `width` | `string` |  | Any CSS length; the block fills its container without one. |
| `height` | `string` |  |  |
| `radius` | `string` |  |  |
