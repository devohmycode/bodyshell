# Context menu

A menu opened by a right click or a long press on an area: entries with icons, separators, a red tone for those that destroy, entries that can be disabled or checked, and their shortcut keys. After the catalogue of SIGMA-UI (MIT).

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/context-menu`, or `npx create-bodyshell add context-menu` in a project made by create-bodyshell
- **Import:** `import ContextMenu from '@/components/ui/bodyshell/ContextMenu.vue'`
- **Brings along:** `dropdown-menu`

## Example

```vue
<ContextMenu :items="menuItems" @select="onMenu">
  <div class="overlays__zone" tabindex="0">
    Right click, long press or the Menu key in this area
  </div>
</ContextMenu>
```

From [`templates/vue/src/pages/gallery/GalleryOverlays.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryOverlays.vue#L176), where it builds and runs; the names it uses without defining them come from that page.

## ContextMenu

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `MenuItem[]` | required |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `id: string` |  |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `default` |  |  |
