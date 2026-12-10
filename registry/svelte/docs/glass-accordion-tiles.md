# Glass accordion tiles

One tile of a GlassAccordionTiles: its question; the `panel` snippet draws its answer.

- **Module:** `glass` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/glass-accordion-tiles.json`, or `npx create-bodyshell add glass-accordion-tiles` in a project made by create-bodyshell
- **Import:** `import GlassAccordionTiles from '$lib/components/ui/bodyshell/GlassAccordionTiles.svelte'`
- **Brings along:** `glass-stage`

## Example

```svelte
<GlassStage class="glass-demo glass-demo--roomy">
  <div class="glass-backdrop" aria-hidden="true">
    <div
      class="glass-shape"
      style="top: 24px; left: 8%; width: 96px; height: 96px; border-radius: 50%; background: hsl(var(--danger))"
    ></div>
    <div
      class="glass-shape"
      style="right: 6%; bottom: 40px; width: 144px; height: 80px; border-radius: 16px; background: hsl(var(--icon)); rotate: 12deg"
    ></div>
  </div>
  <GlassAccordionTiles items={tiles} defaultValue={TILES[0]}>
    {#snippet panel(value)}
      {@const tile = TILES.find((key) => key === value) ?? TILES[0]}
      <p class="glass-step">{t(`gallery.glassDemo.tiles.items.${tile}.text`)}</p>
    {/snippet}
  </GlassAccordionTiles>
</GlassStage>
```

From [`templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte#L926), where it builds and runs; the names it uses without defining them come from that page.

## GlassAccordionTiles

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `readonly GlassAccordionTile[]` | required |  |
| `value` (`bind:value`) | `string \| null` |  | The open tile, or null; bind it to hold it in the page, or leave it out and the tiles hold it. |
| `defaultValue` | `string` |  | The tile open at first. |
| `panel` | `Snippet<[string]>` | required | Draws the answer of the tile whose value it is given. |
| `onchange` | `(value: string \| null) => void` |  |  |

## Types

The same file exports them.

### GlassAccordionTile

One tile of a GlassAccordionTiles: its question; the `panel` snippet draws its answer.

| Field | Type | Description |
| --- | --- | --- |
| `value` | `string` |  |
| `title` | `string` |  |
