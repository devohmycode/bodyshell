# Popover

A small panel that opens beside the element pressed, on any side and aligned to its start, centre or end. It closes on a press outside, on Escape, or from its own content. After the catalogue of SIGMA-UI (MIT).

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/popover`, or `npx create-bodyshell add popover` in a project made by create-bodyshell
- **Import:** `import AppPopover from '@/components/ui/bodyshell/AppPopover.vue'`

## Example

```vue
<AppPopover align="start" width="260px">
  <AppButton>{{ t('gallery.overlays.popovers.dimensions') }}</AppButton>
  <template #content="{ close }">
    <div class="gallery-stack">
      <TextField v-model="width" :label="t('gallery.overlays.popovers.width')" />
      <TextField v-model="height" :label="t('gallery.overlays.popovers.height')" />
      <AppButton variant="primary" size="sm" @click="close">{{ t('gallery.overlays.popovers.apply') }}</AppButton>
    </div>
  </template>
</AppPopover>
```

From [`templates/vue/src/pages/gallery/GalleryOverlays.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryOverlays.vue#L217), where it builds and runs; the names it uses without defining them come from that page.

## AppPopover

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `side` | `'top' \| 'right' \| 'bottom' \| 'left'` | `'bottom'` |  |
| `align` | `'start' \| 'center' \| 'end'` | `'center'` |  |
| `width` | `string` |  | Any CSS length; the content sets the width without one. |
| `open` (`v-model:open`) | `boolean` | `false` |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `openAutoFocus` | `event: Event` | The popover is open and about to move the focus into its content: prevent the event to place the focus yourself. |
| `closeAutoFocus` | `event: Event` | The popover has closed and is about to give the focus back to what opened it: prevent the event to place it yourself. |
| `update:open` | `value: boolean` |  |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `default` |  |  |
| `content` | `close` |  |
