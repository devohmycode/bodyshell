# Glass button group body

One body of glass in a GlassButtonGroup: the items inside it swell, follow and light as one piece. Inverse glass takes the text colour, surface glass the card's, clear glass the stage's tint.

- **Module:** `glass` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/glass-button-group-body`, or `npx create-bodyshell add glass-button-group-body` in a project made by create-bodyshell
- **Import:** `import GlassButtonGroupBody from '@/components/ui/bodyshell/GlassButtonGroupBody.vue'`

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

## GlassButtonGroupBody

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `material` | `Material` | `'surface'` | The body's glass: inverse (the text colour), surface (the card's, default) or clear. |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `default` |  | Its items: GlassButtonGroupItem. |
