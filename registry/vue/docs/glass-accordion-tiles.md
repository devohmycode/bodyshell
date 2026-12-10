# Glass accordion tiles

An accordion of liquid glass tiles on a GlassStage: a block of tiles that part. One spring per tile (stiffness 300, damping 20) drives its panel's height, its margins and its corners: an open tile stands 10 px clear of its neighbours, rounded all round, and the neighbours round the corners facing it. Up to eight tiles. The answer of each tile goes in the slot named after its value. Values from the liquid-glass kit (glass-accordion.tsx, its tiles).

- **Module:** `glass` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/glass-accordion-tiles`, or `npx create-bodyshell add glass-accordion-tiles` in a project made by create-bodyshell
- **Import:** `import GlassAccordionTiles from '@/components/ui/bodyshell/GlassAccordionTiles.vue'`
- **Brings along:** `glass-stage`

## Example

```vue
<GlassStage class="glass-demo glass-demo--roomy">
  <div class="glass-backdrop" aria-hidden="true">
    <div
      class="glass-shape"
      style="top: 24px; left: 8%; width: 96px; height: 96px; border-radius: 50%; background: hsl(var(--danger))"
    />
    <div
      class="glass-shape"
      style="
        right: 6%;
        bottom: 40px;
        width: 144px;
        height: 80px;
        border-radius: 16px;
        background: hsl(var(--icon));
        rotate: 12deg;
      "
    />
  </div>
  <GlassAccordionTiles :items="tiles" :default-value="TILES[0]">
    <template v-for="tile in tiles" #[tile.value]>
      <p class="glass-step">{{ t(`gallery.glassDemo.tiles.items.${tile.value}.text`) }}</p>
    </template>
  </GlassAccordionTiles>
</GlassStage>
```

From [`templates/vue/src/pages/gallery/GalleryGlassDemos.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryGlassDemos.vue#L1145), where it builds and runs; the names it uses without defining them come from that page.

## GlassAccordionTiles

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `readonly GlassAccordionTile[]` | required |  |
| `modelValue` | `string \| null` | `undefined` | The open tile, or null; when the page holds it (v-model). |
| `defaultValue` | `string` | `undefined` | The tile open at first. |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string \| null` |  |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `<item.value>` |  |  |

## Types

The same file exports them.

### GlassAccordionTile

One tile of a GlassAccordionTiles: its question; its answer is the slot named after its value.

| Field | Type | Description |
| --- | --- | --- |
| `value` | `string` |  |
| `title` | `string` |  |
