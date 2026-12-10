# Slider control

A slider over a range of numbers; the part before the thumb takes the accent colour.

- **Module:** `core` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/slider-control.json`, or `npx create-bodyshell add slider-control` in a project made by create-bodyshell
- **Import:** `import SliderControl from '$lib/components/ui/bodyshell/SliderControl.svelte'`

## Example

```svelte
<SliderControl
  bind:value={volume}
  min={0}
  max={100}
  step={1}
  label={t('gallery.controls.choices.volume')}
/>
```

From [`templates/svelte/src/pages/gallery/GalleryControls.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryControls.svelte#L169), where it builds and runs; the names it uses without defining them come from that page.

## SliderControl

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (`bind:value`) | `number` | required |  |
| `min` | `number` | required |  |
| `max` | `number` | required |  |
| `step` | `number` | required |  |
| `label` | `string` | required |  |
| `disabled` | `boolean` | `false` |  |
| `onchange` | `(value: number) => void` |  |  |
