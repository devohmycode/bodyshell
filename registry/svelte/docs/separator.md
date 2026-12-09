# Separator

A thin line that sets groups apart, across or upright; across, it can carry a word in its middle. Screen readers skip it.

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/separator.json`, or `npx create-bodyshell add separator` in a project made by create-bodyshell
- **Import:** `import AppSeparator from '$lib/components/ui/bodyshell/AppSeparator.svelte'`

## Example

```svelte
<AppSeparator />
<AppSeparator label={t('gallery.display.keys.or')} />
```

From [`templates/svelte/src/pages/gallery/GalleryDisplay.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryDisplay.svelte#L230), where it builds and runs; the names it uses without defining them come from that page.

## AppSeparator

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` |  |
| `label` | `string` |  | A word in the middle of a horizontal separator. |
