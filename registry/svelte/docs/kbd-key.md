# Kbd key

A key of the keyboard, as in a shortcut: <KbdKey>Ctrl</KbdKey> + <KbdKey>K</KbdKey>.

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/kbd-key.json`, or `npx create-bodyshell add kbd-key` in a project made by create-bodyshell
- **Import:** `import KbdKey from '$lib/components/ui/bodyshell/KbdKey.svelte'`

## Example

```svelte
<KbdKey>Ctrl</KbdKey>
<KbdKey>K</KbdKey>
```

From [`templates/svelte/src/pages/gallery/GalleryDisplay.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryDisplay.svelte#L195), where it builds and runs; the names it uses without defining them come from that page.

## KbdKey

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |
