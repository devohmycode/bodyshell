# Glass button group body

One body of glass in a GlassButtonGroup: the items inside it swell, follow and light as one piece. Inverse glass takes the text colour, surface glass the card's, clear glass the stage's tint.

- **Module:** `glass` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/glass-button-group-body.json`, or `npx create-bodyshell add glass-button-group-body` in a project made by create-bodyshell
- **Import:** `import GlassButtonGroupBody from '$lib/components/ui/bodyshell/GlassButtonGroupBody.svelte'`

## Example

```svelte
<GlassStage class="glass-demo">
  <div class="glass-backdrop glass-columns" aria-hidden="true">
    <div style="background: hsl(var(--success))"></div>
    <div style="background: hsl(var(--bg))"></div>
    <div style="background: hsl(var(--accent))"></div>
    <div style="background: hsl(var(--fg))"></div>
    <div style="background: hsl(var(--danger))"></div>
    <div style="background: hsl(var(--bg-deep))"></div>
  </div>
  <GlassButtonGroup label={t('gallery.glassDemo.group.label')}>
    <GlassButtonGroupBody material="inverse">
      <GlassButtonGroupItem label={t('gallery.glassDemo.group.back')} reveal>
        {#snippet icon()}<ArrowLeft aria-hidden="true" />{/snippet}
      </GlassButtonGroupItem>
    </GlassButtonGroupBody>
    <GlassButtonGroupBody material="surface">
      <GlassButtonGroupItem label={t('gallery.glassDemo.group.archive')} reveal keep>
        {#snippet icon()}<Archive aria-hidden="true" />{/snippet}
      </GlassButtonGroupItem>
      <GlassButtonGroupItem label={t('gallery.glassDemo.group.report')} reveal keep>
        {#snippet icon()}<Flag aria-hidden="true" />{/snippet}
      </GlassButtonGroupItem>
    </GlassButtonGroupBody>
    <GlassButtonGroupBody material="clear">
      <GlassButtonGroupItem label={t('gallery.glassDemo.group.snooze')} reveal>
        {#snippet icon()}<Clock aria-hidden="true" />{/snippet}
      </GlassButtonGroupItem>
    </GlassButtonGroupBody>
    <GlassButtonGroupBody material="surface">
      <GlassButtonGroupItem label={t('gallery.glassDemo.group.more')}>
        {#snippet icon()}<Ellipsis aria-hidden="true" />{/snippet}
      </GlassButtonGroupItem>
    </GlassButtonGroupBody>
  </GlassButtonGroup>
</GlassStage>
```

From [`templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte#L337), where it builds and runs; the names it uses without defining them come from that page.

## GlassButtonGroupBody

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `material` | `Material` | `'surface'` | The body's glass: inverse (the text colour), surface (the card's, default) or clear. |
| `children` | `Snippet` |  | Its items: GlassButtonGroupItem. |
