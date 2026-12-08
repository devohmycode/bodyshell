# Tooltip

A short label that shows on hover or keyboard focus. The element it describes is written by the caller, with the props it is handed: `{#snippet trigger(props)}<button {...props}>…</button>{/snippet}`.

- **Module:** `core` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/tooltip.json`, or `npx create-bodyshell add tooltip` in a project made by create-bodyshell
- **Import:** `import AppTooltip from '$lib/components/ui/bodyshell/AppTooltip.svelte'`

## Example

```svelte
<AppTooltip text={t('gallery.overlays.popovers.tooltip')} side="bottom">
  {#snippet trigger(props)}
    <AppButton {...props}>{t('gallery.overlays.popovers.tooltipButton')}</AppButton>
  {/snippet}
</AppTooltip>
```

From [`templates/svelte/src/pages/gallery/GalleryOverlays.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryOverlays.svelte#L188), where it builds and runs; the names it uses without defining them come from that page.

## AppTooltip

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `text` | `string` | required |  |
| `side` | `'top' \| 'right' \| 'bottom' \| 'left'` | `'top'` |  |
| `trigger` | `Snippet<[Record<string, unknown>]>` | required |  |
