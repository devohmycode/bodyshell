# Button

A button in four looks (primary, outline, ghost, danger) and three sizes; any attribute of a <button> passes through (onclick, disabled, aria-label…).

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/button.json`, or `npx create-bodyshell add button` in a project made by create-bodyshell
- **Import:** `import AppButton from '$lib/components/ui/bodyshell/AppButton.svelte'`

## Example

```svelte
<AppButton variant="primary">
  <Plus size={15} /> New
</AppButton>
<AppButton>Outline</AppButton>
<AppButton variant="ghost">Subtle</AppButton>
<AppButton variant="danger">
  <Trash size={15} /> Delete
</AppButton>
<AppButton size="sm">Small</AppButton>
<AppButton disabled>Disabled</AppButton>
```

From [`templates/svelte/src/pages/gallery/GalleryControls.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryControls.svelte#L84), where it builds and runs; the names it uses without defining them come from that page.

## AppButton

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `'primary' \| 'outline' \| 'ghost' \| 'danger'` | `'outline'` |  |
| `size` | `'sm' \| 'md' \| 'icon'` | `'md'` |  |
| `children` | `Snippet` |  |  |

It also takes the props of `HTMLButtonAttributes` (from `svelte/elements`).
