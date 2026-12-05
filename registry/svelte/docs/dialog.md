# Dialog

A modal dialog with a title, a close button, a body and an optional footer. Focus stays inside while it is open; Escape or a click on the backdrop closes it.

- **Module:** `core` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/dialog.json`, or `npx create-bodyshell add dialog` in a project made by create-bodyshell
- **Import:** `import AppDialog from '$lib/components/ui/bodyshell/AppDialog.svelte'`

## Example

```svelte
<AppDialog
  bind:open={dialogOpen}
  title="Rename the project"
  description="The blur behind the dialog follows the Settings › Appearance setting."
>
  <TextField bind:value={name} label="Name" />
  {#snippet footer()}
    <AppButton variant="ghost" onclick={() => (dialogOpen = false)}>Cancel</AppButton>
    <AppButton variant="primary" onclick={saveDialog}>Save</AppButton>
  {/snippet}
</AppDialog>
```

From [`templates/svelte/src/pages/gallery/GalleryOverlays.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryOverlays.svelte#L181), where it builds and runs; the names it uses without defining them come from that page.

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
