# Context menu

A menu of actions that opens on a right click, a long press or the Menu key over an area. Arrow keys move, Enter picks, Escape closes; `onselect` hears the id of the action picked. The caller writes the area with the props it is handed: `{#snippet trigger(props)}<div {...props}>…</div>{/snippet}`.

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/context-menu.json`, or `npx create-bodyshell add context-menu` in a project made by create-bodyshell
- **Import:** `import ContextMenu from '$lib/components/ui/bodyshell/ContextMenu.svelte'`
- **Brings along:** `dropdown-menu`

## Example

```svelte
<ContextMenu items={menuItems} onselect={onMenu}>
  {#snippet trigger(props)}
    <!-- Focusable so that the Menu key (or Shift+F10) can open the menu from the keyboard. -->
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <div {...props} class="overlays__zone" tabindex="0">
      Right click, long press or the Menu key in this area
    </div>
  {/snippet}
</ContextMenu>
```

From [`templates/svelte/src/pages/gallery/GalleryOverlays.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryOverlays.svelte#L118), where it builds and runs; the names it uses without defining them come from that page.

## ContextMenu

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `MenuItem[]` | required |  |
| `trigger` | `Snippet<[Record<string, unknown>]>` | required | The area that answers a right click or a long press, drawn with the props it is handed. |
| `onselect` | `(id: string) => void` |  |  |
