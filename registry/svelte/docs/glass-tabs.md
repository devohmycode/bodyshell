# Glass tabs

A segmented control whose selection travels as a glass lens: at rest the lens is a flat highlight under the chosen option, it clears while it travels or is held and frosts back over where it lands. Drag it across, click an option or use the arrow keys. Values from the liquid-glass kit (glass-tabs, glass-lens).

- **Module:** `glass` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/glass-tabs.json`, or `npx create-bodyshell add glass-tabs` in a project made by create-bodyshell
- **Import:** `import GlassTabs from '$lib/components/ui/bodyshell/GlassTabs.svelte'`
- **Brings along:** `glass-stage`

## Example

```svelte
<GlassTabs
  value={range}
  options={ranges}
  label={t('gallery.glassDemo.tabs.label')}
  onchange={chooseRange}
/>
```

From [`templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte#L470), where it builds and runs; the names it uses without defining them come from that page.

## GlassTabs

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `options` | `readonly GlassTabsOption[]` | required |  |
| `value` (`bind:value`) | `string` |  | The chosen option's value; bind it to hold it in the page, or leave it out and the control holds it. |
| `defaultValue` | `string` |  | The option chosen at first, when the control holds it. |
| `label` | `string` | required | What the control is called for a screen reader. |
| `onchange` | `(value: string) => void` |  |  |
