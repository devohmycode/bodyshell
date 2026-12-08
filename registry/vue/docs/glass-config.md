# Glass config

What the glass inside it does unless it says otherwise: the look of every GlassStage's lens, whether held glass follows the pointer, and the tempo of GlassSwap's label changes. It draws nothing of its own.

- **Module:** `glass` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/glass-config`, or `npx create-bodyshell add glass-config` in a project made by create-bodyshell
- **Import:** `import GlassConfig from '@/components/ui/bodyshell/GlassConfig.vue'`
- **Brings along:** `glass-stage`

## Example

```vue
<!-- Every stage and label inside takes these settings, unless it sets its own. -->
<GlassConfig :lens="look.lens" :pull="drag === 'pull'" :tempo="tempo">
  <GalleryGlassDemos :move="drag === 'move'" :home="home" />
</GlassConfig>
```

From [`templates/vue/src/pages/gallery/GalleryGlass.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryGlass.vue#L130), where it builds and runs; the names it uses without defining them come from that page.

## GlassConfig

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `preset` | `LensPreset` | `undefined` | The look of the stages' lens: clear (default), frosted or thick. |
| `lens` | `Partial<LensSettings>` | `undefined` | Settings of the lens laid over the preset, for the stages that do not choose a preset of their own. |
| `pull` | `boolean` | `undefined` | Whether a held glass follows the pointer a little and swings back when let go (on by default). |
| `tempo` | `SwapTempo` | `undefined` | The tempo of label changes (GlassSwap): default, or quick (250 ms instead of about 400). |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `default` |  | The stages and labels these settings reach, however deep inside. |
