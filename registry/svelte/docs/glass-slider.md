# Glass slider

A slider whose thumb is liquid glass: a small pill at rest that opens into a wide lens while held and stretches as it moves. Drag it, click the track to jump, or use the arrow keys (a native range input). Sizes and optics are the liquid-glass kit's (controls/glass: physics.ts, RangeSlider.tsx).

- **Module:** `glass` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/glass-slider.json`, or `npx create-bodyshell add glass-slider` in a project made by create-bodyshell
- **Import:** `import GlassSlider from '$lib/components/ui/bodyshell/GlassSlider.svelte'`
- **Brings along:** `glass-stage`

## Example

```svelte
<GlassStage class="glass-demo glass-demo--column">
  <div class="glass-backdrop" aria-hidden="true">
    <div
      class="glass-shape"
      style="top: 32px; left: 10%; width: 56px; height: 56px; border-radius: 12px; background: hsl(var(--danger)); rotate: 12deg"
    ></div>
  </div>
  <GlassSlider bind:value={brightness} label={t('gallery.glassDemo.sliders.brightness')}>
    {#snippet start()}<Moon aria-hidden="true" />{/snippet}
    {#snippet end()}<Sun aria-hidden="true" />{/snippet}
  </GlassSlider>
  <GlassSlider
    label={t('gallery.glassDemo.sliders.volume')}
    defaultValue={60}
    color="hsl(var(--success))"
  />
</GlassStage>
```

From [`templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte#L545), where it builds and runs; the names it uses without defining them come from that page.

## GlassSlider

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | required | What the slider sets, shown over it. |
| `value` (`bind:value`) | `number` |  | The value; bind it to hold it in the page, or leave it out and the slider holds it. |
| `defaultValue` | `number` |  | The value at first, when the slider holds it. |
| `min` | `number` | `0` |  |
| `max` | `number` | `100` |  |
| `step` | `number` | `1` |  |
| `color` | `string` | `'hsl(var(--accent))'` | The filled part's colour: a theme token by default (`hsl(var(--accent))`). |
| `id` | `string` |  |  |
| `disabled` | `boolean` | `false` |  |
| `aria-describedby` | `string` |  | Passed to the range input. |
| `onchange` | `(value: number) => void` |  |  |
| `start` | `Snippet` |  | An icon before the track. |
| `end` | `Snippet` |  | An icon after the track. |
