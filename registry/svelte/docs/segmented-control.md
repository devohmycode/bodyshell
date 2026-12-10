# Segmented control

A row of exclusive choices in a tray, the one chosen raised in it (Grid, List, Columns). Arrow keys move between the choices and pick them.

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/segmented-control.json`, or `npx create-bodyshell add segmented-control` in a project made by create-bodyshell
- **Import:** `import SegmentedControl from '$lib/components/ui/bodyshell/SegmentedControl.svelte'`

## Example

```svelte
<SegmentedControl
  bind:value={layout}
  options={layoutOptions}
  label={t('gallery.controls.choices.layout')}
/>
```

From [`templates/svelte/src/pages/gallery/GalleryControls.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryControls.svelte#L157), where it builds and runs; the names it uses without defining them come from that page.

## SegmentedControl

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (`bind:value`) | `string` | required |  |
| `options` | `{ value: string; label: string }[]` | required |  |
| `label` | `string` | required |  |
| `onchange` | `(value: string) => void` |  |  |
