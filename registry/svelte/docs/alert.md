# Alert

A message set apart from the page (information, success, warning or danger): an icon, a title, a text and optional actions. A warning or a danger interrupts a screen reader; the rest waits its turn.

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/alert.json`, or `npx create-bodyshell add alert` in a project made by create-bodyshell
- **Import:** `import AppAlert from '$lib/components/ui/bodyshell/AppAlert.svelte'`

## Example

```svelte
<AppAlert title="Update available">
  Version 2.4 installs at the next start.
  {#snippet actions()}
    <AppButton size="sm">Restart</AppButton>
  {/snippet}
</AppAlert>
<AppAlert variant="success" title="Backup complete">
  All 128 files are safe.
</AppAlert>
<AppAlert variant="warning" title="Disk almost full">
  1.2 GB left on this disk.
</AppAlert>
<AppAlert variant="danger" title="Connection lost">
  Changes will be sent when the network is back.
</AppAlert>
```

From [`templates/svelte/src/pages/gallery/GalleryDisplay.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryDisplay.svelte#L107), where it builds and runs; the names it uses without defining them come from that page.

## AppAlert

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `string` |  |  |
| `variant` | `'info' \| 'success' \| 'warning' \| 'danger'` | `'info'` |  |
| `icon` | `LucideIcon` |  | Replaces the icon of the variant. |
| `children` | `Snippet` |  | The text under the title. |
| `actions` | `Snippet` |  | Buttons drawn at the end of the alert. |
