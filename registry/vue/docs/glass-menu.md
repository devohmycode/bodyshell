# Glass menu

A menu of liquid glass on a GlassStage: the button's own glass pours down into the menu, the side facing it first, and runs back when it closes. One entry may hold a submenu: a card of the same glass beside its row, opened by pointing at it, Enter, Space or the right arrow (the left arrow and Escape close it). From the keys the menu opens and closes at once. Values from the liquid-glass kit (glass-menu.tsx and glass-popup.tsx).

- **Module:** `glass` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/glass-menu`, or `npx create-bodyshell add glass-menu` in a project made by create-bodyshell
- **Import:** `import GlassMenu from '@/components/ui/bodyshell/GlassMenu.vue'`
- **Brings along:** `glass-stage`

## Example

```vue
<GlassStage class="glass-demo glass-demo--taller glass-demo--top">
  <div class="glass-backdrop" aria-hidden="true">
    <div
      class="glass-shape"
      style="
        top: 30%;
        left: 8%;
        width: 160px;
        height: 96px;
        border-radius: 16px;
        background: hsl(var(--warning));
        rotate: -6deg;
      "
    />
    <div
      class="glass-shape"
      style="right: 8%; bottom: 32px; width: 96px; height: 96px; border-radius: 50%; background: hsl(var(--icon))"
    />
  </div>
  <GlassMenu :label="t('gallery.glassDemo.menu.more')" :items="trackActions">
    <template #icon><Ellipsis aria-hidden="true" /></template>
  </GlassMenu>
</GlassStage>
```

From [`templates/vue/src/pages/gallery/GalleryGlassDemos.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryGlassDemos.vue#L1041), where it builds and runs; the names it uses without defining them come from that page.

## GlassMenu

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | required | The button's and the menu's accessible name. |
| `items` | `readonly GlassMenuEntry[]` | required |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `openChange` | `open: boolean` | Told when it opens or closes. |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `icon` |  | What the round glass button shows: an icon. |

## Types

The same file exports them.

### GlassMenuEntry

One entry of a GlassMenu: an item (one may hold a submenu's items), or a line between items.

`| { readonly label: string readonly icon?: Component /** Shown in the danger colour. */ readonly danger?: boolean readonly disabled?: boolean readonly onSelect?: () => void /** The submenu's items: they open beside this entry. */ readonly items?: readonly GlassMenuEntry[] } | 'separator'`
