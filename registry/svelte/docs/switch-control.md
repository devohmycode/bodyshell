# Switch control

An on/off switch. `label` names it for screen readers; show a visible label next to it.

- **Module:** `core` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/switch-control.json`, or `npx create-bodyshell add switch-control` in a project made by create-bodyshell
- **Import:** `import SwitchControl from '$lib/components/ui/bodyshell/SwitchControl.svelte'`

## Example

```svelte
<SwitchControl
  bind:checked={notifications}
  label={t('gallery.controls.choices.notifications')}
/>
```

From [`templates/svelte/src/pages/gallery/GalleryControls.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryControls.svelte#L181), where it builds and runs; the names it uses without defining them come from that page.

## SwitchControl

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `checked` (`bind:checked`) | `boolean` | required |  |
| `label` | `string` | required |  |
| `disabled` | `boolean` | `false` |  |
| `onchange` | `(checked: boolean) => void` |  |  |
