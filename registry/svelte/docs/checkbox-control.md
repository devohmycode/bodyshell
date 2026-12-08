# Checkbox control

A checkbox with its label to the right; a click on the label or Space ticks it.

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/checkbox-control.json`, or `npx create-bodyshell add checkbox-control` in a project made by create-bodyshell
- **Import:** `import CheckboxControl from '$lib/components/ui/bodyshell/CheckboxControl.svelte'`

## Example

```svelte
<CheckboxControl bind:checked={remember} label={t('gallery.controls.choices.remember')} />
```

From [`templates/svelte/src/pages/gallery/GalleryControls.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryControls.svelte#L161), where it builds and runs; the names it uses without defining them come from that page.

## CheckboxControl

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `checked` (`bind:checked`) | `boolean` | required |  |
| `label` | `string` | required |  |
| `disabled` | `boolean` | `false` |  |
| `onchange` | `(checked: boolean) => void` |  |  |
