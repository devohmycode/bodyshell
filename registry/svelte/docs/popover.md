# Popover

A floating panel opened by a click on its trigger, for a short form or some details. The caller writes the trigger with the props it is handed (`trigger(props)`); the content is handed a function that closes it.

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/popover.json`, or `npx create-bodyshell add popover` in a project made by create-bodyshell
- **Import:** `import AppPopover from '$lib/components/ui/bodyshell/AppPopover.svelte'`

## Example

```svelte
<AppPopover align="start" width="260px">
  {#snippet trigger(props)}
    <AppButton {...props}>{t('gallery.overlays.popovers.dimensions')}</AppButton>
  {/snippet}
  {#snippet children(close)}
    <div class="gallery-stack">
      <TextField bind:value={width} label={t('gallery.overlays.popovers.width')} />
      <TextField bind:value={height} label={t('gallery.overlays.popovers.height')} />
      <AppButton variant="primary" size="sm" onclick={close}
        >{t('gallery.overlays.popovers.apply')}</AppButton
      >
    </div>
  {/snippet}
</AppPopover>
```

From [`templates/svelte/src/pages/gallery/GalleryOverlays.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryOverlays.svelte#L182), where it builds and runs; the names it uses without defining them come from that page.

## AppPopover

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` (`bind:open`) | `boolean` | `false` |  |
| `side` | `'top' \| 'right' \| 'bottom' \| 'left'` | `'bottom'` |  |
| `align` | `'start' \| 'center' \| 'end'` | `'center'` |  |
| `width` | `string` |  | Any CSS length; the content sets the width without one. |
| `trigger` | `Snippet<[Record<string, unknown>]>` | required | The element that opens the popover, drawn with the props it is handed. |
| `children` | `Snippet<[() => void]>` | required | The content of the panel, handed a function that closes it. |
