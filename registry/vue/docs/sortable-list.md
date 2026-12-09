# Sortable list

A list whose items the user puts in order, by dragging a handle or from the keyboard: Space lifts an item, the arrows move it, Space drops it and Escape puts it back where it was. Each step is said aloud for screen readers. `v-model:items` holds the items; the `item` slot draws one beside its handle.

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/sortable-list`, or `npx create-bodyshell add sortable-list` in a project made by create-bodyshell
- **Import:** `import SortableList from '@/components/ui/bodyshell/SortableList.vue'`

## Example

```vue
<SortableList
  v-model:items="chapters"
  class="display__chapters"
  :label="t('gallery.display.ordering.chapters')"
/>
```

From [`templates/vue/src/pages/gallery/GalleryDisplay.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryDisplay.vue#L342), where it builds and runs; the names it uses without defining them come from that page.

## SortableList

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | required | Names the list. |
| `items` (`v-model:items`) | `SortableItem[]` | required | The items, in their order: each has an id and a label, which names its handle and what is said of its moves. |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:items` | `value: SortableItem[]` |  |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `item` | `item` |  |

## Texts

It reads the vue-i18n keys `controls.sortable.canceled`, `controls.sortable.dropped`, `controls.sortable.handle`, `controls.sortable.instructions`, `controls.sortable.lifted`, `controls.sortable.moved`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
