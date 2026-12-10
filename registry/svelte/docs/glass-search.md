# Glass search

A search field of liquid glass on a GlassStage. Left empty under the pointer or the focus for 2 s, it lets its layers out of its end as a chain of droplets (press one to search only there); typing melts them back and the field grows down into its results. Up and down move through the results, Enter opens one, Escape clears the text, then the layer. Values from the liquid-glass kit (glass-search.tsx, BUD in engine.ts).

- **Module:** `glass` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/glass-search.json`, or `npx create-bodyshell add glass-search` in a project made by create-bodyshell
- **Import:** `import GlassSearch from '$lib/components/ui/bodyshell/GlassSearch.svelte'`
- **Brings along:** `glass-stage`

## Example

```svelte
<GlassStage class="glass-demo glass-demo--roomy glass-demo--top">
  <div class="glass-backdrop" aria-hidden="true">
    <div
      class="glass-shape"
      style="bottom: 40px; left: 16%; width: 80px; height: 80px; border-radius: 50%; background: hsl(var(--accent))"
    ></div>
    <div
      class="glass-shape"
      style="right: 12%; bottom: 24px; width: 144px; height: 96px; border-radius: 24px; background: hsl(var(--success)); rotate: 6deg"
    ></div>
  </div>
  <GlassSearch
    {layers}
    label={t('gallery.glassDemo.search.label')}
    placeholder={opened
      ? t('gallery.glassDemo.search.opened', { name: opened })
      : t('gallery.glassDemo.search.placeholder')}
    resultsLabel={t('gallery.glassDemo.search.results')}
    emptyText={t('gallery.glassDemo.search.none')}
    onrun={(item) => (opened = item.label)}
  />
</GlassStage>
```

From [`templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte#L867), where it builds and runs; the names it uses without defining them come from that page.

## GlassSearch

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `layers` | `readonly GlassSearchLayer[]` | required |  |
| `label` | `string` | required | The field's accessible name. |
| `placeholder` | `string` |  |  |
| `resultsLabel` | `string` | required | The results' accessible name. |
| `emptyText` | `string` | required | What shows when nothing matches. |
| `onrun` | `(item: GlassSearchItem, layer: GlassSearchLayer) => void` |  | A result was opened (Enter, or a press on it). |

## Types

The same file exports them.

### GlassSearchItem

A result of a GlassSearch: its name and a line under it.

| Field | Type | Description |
| --- | --- | --- |
| `label` | `string` |  |
| `description?` | `string` |  |

### GlassSearchLayer

A place to search in: its name and icon (its droplet), and what it holds.

| Field | Type | Description |
| --- | --- | --- |
| `value` | `string` |  |
| `label` | `string` |  |
| `icon` | `LucideIcon` |  |
| `items` | `readonly GlassSearchItem[]` |  |
