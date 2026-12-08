# Glass button group

A toolbar of glass buttons: related actions share one body of glass that swells as a whole under the pointer, and an icon opens into its word while pointed at or focused. Bodies (GlassButtonGroupBody) are of inverse, surface or clear glass; clear glass turns its text light over a dark picture. The buttons are GlassButtonGroupItem. Values from the liquid-glass kit.

- **Module:** `glass` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/glass-button-group`, or `npx create-bodyshell add glass-button-group` in a project made by create-bodyshell
- **Import:** `import GlassButtonGroup from '@/components/ui/bodyshell/GlassButtonGroup.vue'`
- **Brings along:** `glass-stage`

## Example

```vue
<GlassStage class="glass-demo">
  <div class="glass-backdrop glass-columns" aria-hidden="true">
    <div style="background: hsl(var(--success))" />
    <div style="background: hsl(var(--bg))" />
    <div style="background: hsl(var(--accent))" />
    <div style="background: hsl(var(--fg))" />
    <div style="background: hsl(var(--danger))" />
    <div style="background: hsl(var(--bg-deep))" />
  </div>
  <GlassButtonGroup :label="t('gallery.glassDemo.group.label')">
    <GlassButtonGroupBody material="inverse">
      <GlassButtonGroupItem :label="t('gallery.glassDemo.group.back')" reveal>
        <template #icon><ArrowLeft aria-hidden="true" /></template>
      </GlassButtonGroupItem>
    </GlassButtonGroupBody>
    <GlassButtonGroupBody material="surface">
      <GlassButtonGroupItem :label="t('gallery.glassDemo.group.archive')" reveal keep>
        <template #icon><Archive aria-hidden="true" /></template>
      </GlassButtonGroupItem>
      <GlassButtonGroupItem :label="t('gallery.glassDemo.group.report')" reveal keep>
        <template #icon><Flag aria-hidden="true" /></template>
      </GlassButtonGroupItem>
    </GlassButtonGroupBody>
    <GlassButtonGroupBody material="clear">
      <GlassButtonGroupItem :label="t('gallery.glassDemo.group.snooze')" reveal>
        <template #icon><Clock aria-hidden="true" /></template>
      </GlassButtonGroupItem>
    </GlassButtonGroupBody>
    <GlassButtonGroupBody material="surface">
      <GlassButtonGroupItem :label="t('gallery.glassDemo.group.more')">
        <template #icon><Ellipsis aria-hidden="true" /></template>
      </GlassButtonGroupItem>
    </GlassButtonGroupBody>
  </GlassButtonGroup>
</GlassStage>
```

From [`templates/vue/src/pages/gallery/GalleryGlassDemos.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryGlassDemos.vue#L468), where it builds and runs; the names it uses without defining them come from that page.

## GlassButtonGroup

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | required | What the toolbar is called for a screen reader. |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `default` |  | The bodies of glass: GlassButtonGroupBody, each holding GlassButtonGroupItem. |

## Types

The same file exports them.

### GlassGroupContext

| Field | Type | Description |
| --- | --- | --- |
| `keep` | `Readonly<Ref<boolean>>` | Whether the items marked `keep` stay open: when the stage is wide enough. |
| `follow` | `() => void` | Tells the glass to follow the bodies' sizes for a moment. |
