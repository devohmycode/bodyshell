# Glass config

What the glass inside it does unless it says otherwise: the look of every GlassStage's lens, whether held glass follows the pointer, and the tempo of GlassSwap's label changes. It draws nothing of its own.

- **Module:** `glass` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/glass-config.json`, or `npx create-bodyshell add glass-config` in a project made by create-bodyshell
- **Import:** `import GlassConfig from '$lib/components/ui/bodyshell/GlassConfig.svelte'`
- **Brings along:** `glass-stage`

## Example

```svelte
<!-- Every stage and label inside takes these settings, unless it sets its own. -->
<GlassConfig lens={look.lens} pull={drag === 'pull'} {tempo}>
  <GalleryGlassDemos move={drag === 'move'} {home} />
</GlassConfig>
```

From [`templates/svelte/src/pages/gallery/GalleryGlass.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryGlass.svelte#L150), where it builds and runs; the names it uses without defining them come from that page.

## GlassConfig

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `preset` | `LensPreset` |  | The look of the stages' lens: clear (default), frosted or thick. |
| `lens` | `Partial<LensSettings>` |  | Settings of the lens laid over the preset, for the stages that do not choose a preset of their own. |
| `pull` | `boolean` |  | Whether a held glass follows the pointer a little and swings back when let go (on by default). |
| `tempo` | `SwapTempo` |  | The tempo of label changes (GlassSwap): default, or quick (250 ms instead of about 400). |
| `children` | `Snippet` |  | The stages and labels these settings reach, however deep inside. |
