# Badge

A small rounded label (a state, a count, a tag), neutral, accented, outlined or in a state's colour; an icon put in it is sized to the text.

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/badge.json`, or `npx create-bodyshell add badge` in a project made by create-bodyshell
- **Import:** `import AppBadge from '$lib/components/ui/bodyshell/AppBadge.svelte'`

## Example

```svelte
<AppBadge>Neutral</AppBadge>
<AppBadge variant="accent">Accent</AppBadge>
<AppBadge variant="outline">Outline</AppBadge>
<AppBadge variant="success">
  <Check /> Published
</AppBadge>
<AppBadge variant="warning">Draft</AppBadge>
<AppBadge variant="danger">Rejected</AppBadge>
```

From [`templates/svelte/src/pages/gallery/GalleryDisplay.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryDisplay.svelte#L94), where it builds and runs; the names it uses without defining them come from that page.

## AppBadge

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `'neutral' \| 'accent' \| 'outline' \| 'success' \| 'warning' \| 'danger'` | `'neutral'` |  |
| `children` | `Snippet` |  |  |
