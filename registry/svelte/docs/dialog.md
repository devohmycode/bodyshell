# Dialog

A modal dialog with a title, a close button, a body and an optional footer. Focus stays inside while it is open; Escape or a click on the backdrop closes it.

- **Module:** `core` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/dialog.json`, or `npx create-bodyshell add dialog` in a project made by create-bodyshell
- **Import:** `import AppDialog from '$lib/components/ui/bodyshell/AppDialog.svelte'`

## Example

```svelte
<AppDialog
  bind:open={dialogOpen}
  title={t('gallery.overlays.dialog.title')}
  description={t('gallery.overlays.dialog.description')}
>
  <TextField bind:value={name} label={t('gallery.overlays.dialog.name')} />
  {#snippet footer()}
    <AppButton variant="ghost" onclick={() => (dialogOpen = false)}
      >{t('gallery.overlays.dialog.cancel')}</AppButton
    >
    <AppButton variant="primary" onclick={saveDialog}
      >{t('gallery.overlays.dialog.save')}</AppButton
    >
  {/snippet}
</AppDialog>
```

From [`templates/svelte/src/pages/gallery/GalleryOverlays.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryOverlays.svelte#L239), where it builds and runs; the names it uses without defining them come from that page.

## AppDialog

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` (`bind:open`) | `boolean` | required |  |
| `title` | `string` | required |  |
| `description` | `string` |  |  |
| `width` | `string` | `'520px'` |  |
| `children` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |

## Texts

It reads the message keys `common.close`. The registry publishes them, in English and French, in `$lib/components/ui/bodyshell/shared/i18n.svelte.ts`; `setBodyshellLanguage('fr')` from that file switches them.
