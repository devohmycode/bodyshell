# Sheet

A panel that slides in from an edge of the window, with a title, a close button, a body and an optional footer. Like a dialog, focus stays inside while it is open; Escape or a click on the backdrop closes it.

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/sheet.json`, or `npx create-bodyshell add sheet` in a project made by create-bodyshell
- **Import:** `import AppSheet from '$lib/components/ui/bodyshell/AppSheet.svelte'`

## Example

```svelte
<AppSheet
  bind:open={sheetOpen}
  title={t('gallery.overlays.sheet.title')}
  description={t('gallery.overlays.sheet.description')}
>
  <div class="gallery-stack">
    <div class="setting-row">
      <span class="setting-row__label">{t('gallery.overlays.sheet.alerts')}</span>
      <SwitchControl bind:checked={alerts} label={t('gallery.overlays.sheet.alerts')} />
    </div>
    <div class="setting-row">
      <span class="setting-row__label">{t('gallery.overlays.sheet.sounds')}</span>
      <SwitchControl bind:checked={sounds} label={t('gallery.overlays.sheet.sounds')} />
    </div>
  </div>
  {#snippet footer()}
    <AppButton variant="primary" onclick={() => (sheetOpen = false)}
      >{t('gallery.overlays.sheet.done')}</AppButton
    >
  {/snippet}
</AppSheet>
```

From [`templates/svelte/src/pages/gallery/GalleryOverlays.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryOverlays.svelte#L268), where it builds and runs; the names it uses without defining them come from that page.

## AppSheet

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` (`bind:open`) | `boolean` | required |  |
| `title` | `string` | required |  |
| `description` | `string` |  |  |
| `side` | `'right' \| 'left' \| 'top' \| 'bottom'` | `'right'` | The edge of the window the panel slides from. |
| `size` | `string` | `'380px'` | Any CSS length: the width of a side panel, the height of a top or bottom one. |
| `children` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |

## Texts

It reads the message keys `common.close`. The registry publishes them, in English and French, in `$lib/components/ui/bodyshell/shared/i18n.svelte.ts`; `setBodyshellLanguage('fr')` from that file switches them.
