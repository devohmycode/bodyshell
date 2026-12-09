# Menu select

A dropdown list of choices, in one list or in groups set apart by a line. Arrow keys move, Enter picks, typing jumps to a choice; `onpreview` hears the choice under the pointer or the keys (a blend mode tried before it is picked), and `onclose` hears the list close.

- **Module:** `core` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/menu-select.json`, or `npx create-bodyshell add menu-select` in a project made by create-bodyshell
- **Import:** `import MenuSelect from '$lib/components/ui/bodyshell/MenuSelect.svelte'`

## Example

```svelte
<MenuSelect
  bind:value={density}
  options={densityOptions}
  label={t('gallery.controls.choices.density')}
/>
```

From [`templates/svelte/src/pages/gallery/GalleryControls.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryControls.svelte#L147), where it builds and runs; the names it uses without defining them come from that page.

## MenuSelect

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (`bind:value`) | `string` | required |  |
| `options` | `MenuOption[]` |  |  |
| `groups` | `MenuOption[][]` |  |  |
| `label` | `string` | required |  |
| `onchange` | `(value: string) => void` |  |  |
| `onpreview` | `(value: string) => void` |  |  |
| `onclose` | `() => void` |  |  |

## Types

The same file exports them.

### MenuOption

| Field | Type | Description |
| --- | --- | --- |
| `value` | `string` |  |
| `label` | `string` |  |
