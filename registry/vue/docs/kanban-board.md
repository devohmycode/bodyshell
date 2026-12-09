# Kanban board

A board of columns whose cards the user moves, within a column and from one to another, by dragging a handle or from the keyboard. Space lifts a card, the arrows move it (left and right change its column), Space drops it and Escape puts it back where it was. Each step is said aloud for screen readers. `v-model:columns` holds the columns; the `card` slot draws a card.

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/kanban-board`, or `npx create-bodyshell add kanban-board` in a project made by create-bodyshell
- **Import:** `import KanbanBoard from '@/components/ui/bodyshell/KanbanBoard.vue'`

## Example

```vue
<KanbanBoard v-model:columns="board" />
```

From [`templates/vue/src/pages/gallery/GalleryDisplay.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryDisplay.vue#L335), where it builds and runs; the names it uses without defining them come from that page.

## KanbanBoard

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `columns` (`v-model:columns`) | `KanbanColumn[]` | required | The columns, with their cards in their places. |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:columns` | `value: KanbanColumn[]` |  |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `card` | `card, column` |  |

## Types

The same file exports them.

### KanbanColumn

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` |  |
| `title` | `string` |  |
| `items` | `SortableItem[]` | Its cards: each has an id and a label, which names its handle and what is said of its moves. |

## Texts

It reads the vue-i18n keys `controls.sortable.canceled`, `controls.sortable.dropped`, `controls.sortable.droppedIn`, `controls.sortable.handle`, `controls.sortable.instructions`, `controls.sortable.lifted`, `controls.sortable.moved`, `controls.sortable.movedIn`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
