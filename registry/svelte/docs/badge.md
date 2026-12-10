# Badge

A small rounded label (a state, a count, a tag), neutral, accented, outlined or in a state's colour; an icon put in it is sized to the text.

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/badge.json`, or `npx create-bodyshell add badge` in a project made by create-bodyshell
- **Import:** `import AppBadge from '$lib/components/ui/bodyshell/AppBadge.svelte'`

## Example

```svelte
<AppBadge>{t('gallery.display.badges.neutral')}</AppBadge>
<AppBadge variant="accent">{t('gallery.display.badges.accent')}</AppBadge>
<AppBadge variant="outline">{t('gallery.display.badges.outline')}</AppBadge>
<AppBadge variant="success">
  <Check />
  {t('gallery.display.badges.published')}
</AppBadge>
<AppBadge variant="warning">{t('gallery.display.badges.draft')}</AppBadge>
<AppBadge variant="danger">{t('gallery.display.badges.rejected')}</AppBadge>
```

From [`templates/svelte/src/pages/gallery/GalleryDisplay.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryDisplay.svelte#L131), where it builds and runs; the names it uses without defining them come from that page.

## AppBadge

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `'neutral' \| 'accent' \| 'outline' \| 'success' \| 'warning' \| 'danger'` | `'neutral'` |  |
| `children` | `Snippet` |  |  |
