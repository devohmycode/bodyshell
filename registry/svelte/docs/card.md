# Card

A framed group in the theme's surface colour: a title (with an optional icon and a line under it), its content and, at the bottom, optional actions. `extra` puts a badge, a link or a menu at the end of the title.

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/card.json`, or `npx create-bodyshell add card` in a project made by create-bodyshell
- **Import:** `import AppCard from '$lib/components/ui/bodyshell/AppCard.svelte'`

## Example

```svelte
<AppCard
  title={t('gallery.display.cards.storage.title')}
  description={t('gallery.display.cards.storage.description')}
  icon={HardDrive}
>
  {#snippet extra()}
    <AppBadge variant="warning">{formatPercent(0.62)}</AppBadge>
  {/snippet}
  <ProgressBar value={62} label={t('gallery.display.cards.storage.label')} />
  {#snippet actions()}
    <AppButton variant="ghost">{t('gallery.display.cards.details')}</AppButton>
    <AppButton variant="primary">{t('gallery.display.cards.free')}</AppButton>
  {/snippet}
</AppCard>
<AppCard
  title={t('gallery.display.cards.release.title')}
  description={t('gallery.display.cards.release.description')}
>
  {t('gallery.display.cards.release.text')}
</AppCard>
<AppCard>{t('gallery.display.cards.plain')}</AppCard>
```

From [`templates/svelte/src/pages/gallery/GalleryDisplay.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryDisplay.svelte#L269), where it builds and runs; the names it uses without defining them come from that page.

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
