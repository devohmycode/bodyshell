# Glass button group

A toolbar of glass buttons: related actions share one body of glass that swells as a whole under the pointer, and an icon opens into its word while pointed at or focused. Bodies (GlassButtonGroupBody) are of inverse, surface or clear glass; clear glass turns its text light over a dark picture. The buttons are GlassButtonGroupItem. Values from the liquid-glass kit.

- **Module:** `glass` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/glass-button-group.json`, or `npx create-bodyshell add glass-button-group` in a project made by create-bodyshell
- **Import:** `import GlassButtonGroup from '$lib/components/ui/bodyshell/GlassButtonGroup.svelte'`
- **Brings along:** `glass-stage`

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

From [`templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte#L388), where it builds and runs; the names it uses without defining them come from that page.

## GlassButtonGroup

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | required | What the toolbar is called for a screen reader. |
| `children` | `Snippet` |  | The bodies of glass: GlassButtonGroupBody, each holding GlassButtonGroupItem. |

## Types

The same file exports them.

### GlassGroupContext

| Field | Type | Description |
| --- | --- | --- |
| `keep` | `boolean` | Whether the items marked `keep` stay open: when the stage is wide enough. |
| `follow` | `() => void` | Tells the glass to follow the bodies' sizes for a moment. |
