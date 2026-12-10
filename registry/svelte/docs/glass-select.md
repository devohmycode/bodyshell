# Glass select

One choice of a GlassSelect.

- **Module:** `glass` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/glass-select.json`, or `npx create-bodyshell add glass-select` in a project made by create-bodyshell
- **Import:** `import GlassSelect from '$lib/components/ui/bodyshell/GlassSelect.svelte'`
- **Brings along:** `glass-stage`

## Example

```svelte
<GlassStage class="glass-demo glass-demo--roomy glass-demo--top">
  <div class="glass-backdrop" aria-hidden="true">
    <div
      class="glass-shape"
      style="bottom: 32px; left: 10%; width: 96px; height: 96px; border-radius: 50%; background: hsl(var(--icon))"
    ></div>
    <div
      class="glass-shape"
      style="top: 40%; right: 8%; width: 144px; height: 64px; border-radius: 16px; background: hsl(var(--accent)); rotate: 12deg"
    ></div>
  </div>
  <GlassSelect
    label={t('gallery.glassDemo.select.label')}
    placeholder={t('gallery.glassDemo.select.placeholder')}
    options={speeds}
  />
</GlassStage>
```

From [`templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte#L755), where it builds and runs; the names it uses without defining them come from that page.

## GlassSelect

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | required | The select's name, shown above it. |
| `placeholder` | `string` |  | What the button says while nothing is chosen. |
| `options` | `readonly GlassSelectOption[]` | required |  |
| `value` (`bind:value`) | `string` |  | The value chosen; bind it to hold it in the page, or leave it out and the select holds it. |
| `defaultValue` | `string` |  | The value chosen at first, when the select holds it. |
| `onchange` | `(value: string) => void` |  |  |

## Types

The same file exports them.

### GlassSelectOption

One choice of a GlassSelect.

| Field | Type | Description |
| --- | --- | --- |
| `value` | `string` |  |
| `label` | `string` |  |
| `disabled?` | `boolean` |  |
