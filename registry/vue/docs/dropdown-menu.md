# Dropdown menu

A menu that opens from the button it wraps: entries with an icon if wished, in red, set apart by a separator, greyed out or checked, and their shortcut keys. Picking one reports its id.

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/dropdown-menu`, or `npx create-bodyshell add dropdown-menu` in a project made by create-bodyshell
- **Import:** `import DropdownMenu from '@/components/ui/bodyshell/DropdownMenu.vue'`

## Example

```vue
<DropdownMenu :items="menuItems" align="start" @select="selectAction">
  <AppButton ref="actions"> {{ t('gallery.overlays.menus.trigger') }} <Ellipsis :size="15" /> </AppButton>
</DropdownMenu>
```

From [`templates/vue/src/pages/gallery/GalleryOverlays.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryOverlays.vue#L456), where it builds and runs; the names it uses without defining them come from that page.

## DropdownMenu

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `MenuItem[]` | required |  |
| `align` | `'start' \| 'center' \| 'end'` |  |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `id: string` |  |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `default` |  |  |

## Types

The same file exports them.

### MenuItem

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` |  |
| `label` | `string` |  |
| `icon?` | `Component` |  |
| `danger?` | `boolean` |  |
| `separated?` | `boolean` | Draws a separator above the item. |
| `disabled?` | `boolean` |  |
| `reason?` | `string` | Explanation displayed below the label of an unavailable action. |
| `checked?` | `boolean` | Makes the item one that is on or off, with a check when on. Picking it reports its id as any other: the parent flips the value. |
| `shortcut?` | `string[]` | The keys of the item's shortcut, shown at the end of its row. The menu does not set the shortcut. |
