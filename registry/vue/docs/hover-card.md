# Hover card

A card of richer content that opens beside an element, most often a link, when the pointer rests on it or the focus comes, after a short delay (`openDelay`), on the side chosen. After the catalogue of SIGMA-UI (MIT).

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/hover-card`, or `npx create-bodyshell add hover-card` in a project made by create-bodyshell
- **Import:** `import HoverCard from '@/components/ui/bodyshell/HoverCard.vue'`

## Example

```vue
<HoverCard align="start">
  <a class="overlays__link" href="#/settings/about">{{ t('gallery.overlays.popovers.handle') }}</a>
  <template #content>
    <div class="overlays__profile">
      <AppAvatar :name="t('gallery.overlays.popovers.name')" size="sm" />
      <div>
        <p class="overlays__name">{{ t('gallery.overlays.popovers.name') }}</p>
        <p class="gallery-note">{{ t('gallery.overlays.popovers.bio') }}</p>
      </div>
    </div>
  </template>
</HoverCard>
```

From [`templates/vue/src/pages/gallery/GalleryOverlays.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryOverlays.vue#L257), where it builds and runs; the names it uses without defining them come from that page.

## HoverCard

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `side` | `'top' \| 'right' \| 'bottom' \| 'left'` | `'bottom'` |  |
| `align` | `'start' \| 'center' \| 'end'` | `'center'` |  |
| `openDelay` | `number` | `400` | Milliseconds the pointer rests before the card opens. |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `default` |  |  |
| `content` |  |  |
