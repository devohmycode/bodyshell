# Dropdown menu

A menu of actions opened by its trigger (a click, Enter, Space or the down arrow). Arrow keys move, Enter picks, Escape closes; `onselect` hears the id of the action picked. The caller writes the trigger with the props it is handed: `{#snippet trigger(props)}<button {...props}>…</button>{/snippet}`.

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/dropdown-menu.json`, or `npx create-bodyshell add dropdown-menu` in a project made by create-bodyshell
- **Import:** `import DropdownMenu from '$lib/components/ui/bodyshell/DropdownMenu.svelte'`

## Example

```svelte
<DropdownMenu items={menuItems} align="start" onselect={onMenu}>
  {#snippet trigger(props)}
    <AppButton {...props}>
      {t('gallery.overlays.menus.trigger')}
      <Ellipsis size={15} />
    </AppButton>
  {/snippet}
</DropdownMenu>
```

From [`templates/svelte/src/pages/gallery/GalleryOverlays.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryOverlays.svelte#L153), where it builds and runs; the names it uses without defining them come from that page.

## DropdownMenu

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `MenuItem[]` | required |  |
| `align` | `'start' \| 'center' \| 'end'` | `'end'` |  |
| `trigger` | `Snippet<[Record<string, unknown>]>` | required | The element that opens the menu, drawn with the props it is handed. |
| `onselect` | `(id: string) => void` |  |  |

## Types

The same file exports them.

### MenuItem

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` |  |
| `label` | `string` |  |
| `icon?` | `LucideIcon` |  |
| `danger?` | `boolean` |  |
| `separated?` | `boolean` | Draws a separator above the item. |
| `disabled?` | `boolean` |  |
