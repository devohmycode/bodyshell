# Glass button group item

A button of a GlassButtonGroup: an icon that opens into its word while pointed at or focused from the keyboard (`reveal`), or stays open while the stage is wide enough (`keep`). The body's glass follows. Any attribute of a <button> passes through (onclick, disabled…).

- **Module:** `glass` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/glass-button-group-item.json`, or `npx create-bodyshell add glass-button-group-item` in a project made by create-bodyshell
- **Import:** `import GlassButtonGroupItem from '$lib/components/ui/bodyshell/GlassButtonGroupItem.svelte'`
- **Brings along:** `glass-stage`, `glass-button-group`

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

## GlassButtonGroupItem

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | required | Its name, and the word it opens into when `reveal` is set. |
| `reveal` | `boolean` | `false` | Opens into its word while pointed at or focused from the keyboard. |
| `keep` | `boolean` | `false` | Stays open while the stage is wide enough. |
| `icon` | `Snippet` |  | The item's icon. |

It also takes the props of `Omit<HTMLButtonAttributes, 'children'>` (from `svelte/elements`).
