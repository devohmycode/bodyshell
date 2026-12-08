# Progress bar

A bar that fills as a task goes on; while the amount is not known (`null`), a stripe slides along it instead.

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/progress-bar.json`, or `npx create-bodyshell add progress-bar` in a project made by create-bodyshell
- **Import:** `import ProgressBar from '$lib/components/ui/bodyshell/ProgressBar.svelte'`

## Example

```svelte
<ProgressBar value={progress} label={t('gallery.display.waiting.progressLabel')} />
<ProgressBar value={null} label={t('gallery.display.waiting.unknown')} />
```

From [`templates/svelte/src/pages/gallery/GalleryDisplay.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryDisplay.svelte#L168), where it builds and runs; the names it uses without defining them come from that page.

## ProgressBar

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `number \| null` | required | From 0 to `max`; `null` while the amount is not known. |
| `max` | `number` | `100` |  |
| `label` | `string` | required |  |
