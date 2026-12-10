# Glass slide to confirm

Slide to confirm: a glass thumb dragged to the end of its track runs an action, then the track draws in to the thumb while it runs and the thumb takes the accent colour once it is done. A flick past half way confirms too; let go early and it springs back. Values from the liquid-glass kit (see shared/glass).

- **Module:** `glass` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/glass-slide-to-confirm.json`, or `npx create-bodyshell add glass-slide-to-confirm` in a project made by create-bodyshell
- **Import:** `import GlassSlideToConfirm from '$lib/components/ui/bodyshell/GlassSlideToConfirm.svelte'`
- **Brings along:** `glass-stage`, `glass-swap`

## Example

```svelte
<GlassStage class="glass-demo">
  <div class="glass-backdrop" aria-hidden="true">
    <div
      class="glass-shape"
      style="top: 9%; right: 9%; width: 56px; height: 56px; border-radius: 50%; background: hsl(var(--accent))"
    ></div>
  </div>
  <GlassSlideToConfirm
    label={t('gallery.glassDemo.slide.label')}
    labels={slideLabels}
    onconfirm={simulate}
  />
</GlassStage>
```

From [`templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte#L429), where it builds and runs; the names it uses without defining them come from that page.

## GlassSlideToConfirm

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | required | What the track says, and the slider's name: "Slide to send". |
| `labels` | `{ readonly pending: string; readonly success: string }` | required | What it says while the action runs, and once it is done. |
| `onconfirm` | `() => Promise<unknown> \| void` | required | The action; the slide stays pending until the promise it returns settles, and says it is done if it resolves. |
