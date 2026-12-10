# Hover card

A card of details that shows when the pointer rests on an element (a link, most often) or when it takes the keyboard focus. The caller writes that element with the props it is handed (`trigger(props)`).

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/hover-card.json`, or `npx create-bodyshell add hover-card` in a project made by create-bodyshell
- **Import:** `import HoverCard from '$lib/components/ui/bodyshell/HoverCard.svelte'`

## Example

```svelte
<HoverCard align="start">
  {#snippet trigger(props)}
    <a {...props} class="overlays__link" href="#/settings/about"
      >{t('gallery.overlays.popovers.handle')}</a
    >
  {/snippet}
  <div class="overlays__profile">
    <AppAvatar name={t('gallery.overlays.popovers.name')} size="sm" />
    <div>
      <p class="overlays__name">{t('gallery.overlays.popovers.name')}</p>
      <p class="gallery-note">{t('gallery.overlays.popovers.bio')}</p>
    </div>
  </div>
</HoverCard>
```

From [`templates/svelte/src/pages/gallery/GalleryOverlays.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryOverlays.svelte#L198), where it builds and runs; the names it uses without defining them come from that page.

## HoverCard

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `side` | `'top' \| 'right' \| 'bottom' \| 'left'` | `'bottom'` |  |
| `align` | `'start' \| 'center' \| 'end'` | `'center'` |  |
| `openDelay` | `number` | `400` | Milliseconds the pointer rests before the card opens. |
| `trigger` | `Snippet<[Record<string, unknown>]>` | required | The element the card describes, drawn with the props it is handed. |
| `children` | `Snippet` | required | The content of the card. |
