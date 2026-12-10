# Confirm dialog

A dialog that asks to confirm an action, with a confirm and a cancel button. Unlike AppDialog it does not close on a click outside: it waits for an answer. The focus starts on Cancel; Escape closes it.

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/confirm-dialog.json`, or `npx create-bodyshell add confirm-dialog` in a project made by create-bodyshell
- **Import:** `import ConfirmDialog from '$lib/components/ui/bodyshell/ConfirmDialog.svelte'`
- **Brings along:** `button`

## Example

```svelte
<ConfirmDialog
  bind:open={confirmOpen}
  title={t('gallery.overlays.confirm.title')}
  description={t('gallery.overlays.confirm.description')}
  confirmLabel={t('gallery.overlays.confirm.confirm')}
  danger
  onconfirm={() => notify(t('gallery.overlays.confirm.deleted'), 'danger')}
/>
```

From [`templates/svelte/src/pages/gallery/GalleryOverlays.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryOverlays.svelte#L257), where it builds and runs; the names it uses without defining them come from that page.

## ConfirmDialog

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` (`bind:open`) | `boolean` | required |  |
| `title` | `string` | required |  |
| `description` | `string` |  |  |
| `confirmLabel` | `string` |  |  |
| `cancelLabel` | `string` |  |  |
| `danger` | `boolean` | `false` | The action cannot be undone: the confirm button takes the danger colour. |
| `children` | `Snippet` |  |  |
| `onconfirm` | `() => void` |  |  |
| `oncancel` | `() => void` |  |  |

## Texts

It reads the message keys `common.cancel`, `common.confirm`. The registry publishes them, in English and French, in `$lib/components/ui/bodyshell/shared/i18n.svelte.ts`; `setBodyshellLanguage('fr')` from that file switches them.
