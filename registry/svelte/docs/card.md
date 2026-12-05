# Card

A framed group in the theme's surface colour: a title (with an optional icon and a line under it), its content and, at the bottom, optional actions. `extra` puts a badge, a link or a menu at the end of the title.

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/card.json`, or `npx create-bodyshell add card` in a project made by create-bodyshell
- **Import:** `import AppCard from '$lib/components/ui/bodyshell/AppCard.svelte'`

## Example

```svelte
<AppCard title="Storage" description="12.4 GB of 20 GB used" icon={HardDrive}>
  {#snippet extra()}
    <AppBadge variant="warning">62%</AppBadge>
  {/snippet}
  <ProgressBar value={62} label="Storage used" />
  {#snippet actions()}
    <AppButton variant="ghost">Details</AppButton>
    <AppButton variant="primary">Free up space</AppButton>
  {/snippet}
</AppCard>
<AppCard title="Release notes" description="Version 1.14">
  Fixes the sync of large folders and makes the search faster.
</AppCard>
<AppCard>A card without a title holds its content alone.</AppCard>
```

From [`templates/svelte/src/pages/gallery/GalleryDisplay.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryDisplay.svelte#L219), where it builds and runs; the names it uses without defining them come from that page.

## AppCard

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `string` |  |  |
| `description` | `string` |  | A line under the title. |
| `icon` | `LucideIcon` |  |  |
| `level` | `2 \| 3 \| 4 \| 5 \| 6` | `3` | The level of the title's heading in the page's outline. |
| `extra` | `Snippet` |  | At the end of the title's row. |
| `actions` | `Snippet` |  | Buttons under the content, at its end. |
| `children` | `Snippet` |  |  |
