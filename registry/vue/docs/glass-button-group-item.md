# Glass button group item

A button of a GlassButtonGroup: an icon that opens into its word while pointed at or focused from the keyboard (`reveal`), or stays open while the stage is wide enough (`keep`). The body's glass follows.

- **Module:** `glass` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/glass-button-group-item`, or `npx create-bodyshell add glass-button-group-item` in a project made by create-bodyshell
- **Import:** `import GlassButtonGroupItem from '@/components/ui/bodyshell/GlassButtonGroupItem.vue'`
- **Brings along:** `glass-stage`, `glass-button-group`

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

## GlassButtonGroupItem

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | required | Its name, and the word it opens into when `reveal` is set. |
| `reveal` | `boolean` | `false` | Opens into its word while pointed at or focused from the keyboard. |
| `keep` | `boolean` | `false` | Stays open while the stage is wide enough. |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `icon` |  | The item's icon. |
