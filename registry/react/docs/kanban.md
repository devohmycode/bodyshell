# Kanban

A board of columns whose cards the user moves, within a column and from one to another, by dragging a handle or from the keyboard. Space lifts a card, the arrows move it (left and right change its column), Space drops it and Escape puts it back where it was. Each step is said aloud for screen readers.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/kanban`, or `npx create-bodyshell add kanban` in a project made by create-bodyshell
- **Import:** `import { Kanban } from "@/components/ui/bodyshell/kanban"`
- **Brings along:** `sortable-list`

## Example

```tsx
<Kanban columns={named} onColumnsChange={setBoard} labels={t.ui.sortable} />
```

From [`templates/react/src/pages/gallery/ControlsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/ControlsMore.tsx#L1086), where it builds and runs; the names it uses without defining them come from that page.

## Kanban

Generic over `T extends SortableItem`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `columns` | `ReadonlyArray<KanbanColumn<T>>` | required |  |
| `onColumnsChange` | `(columns: KanbanColumn<T>[]) => void` | required | The columns with their cards in their new places, after each move. |
| `renderCard` | `(card: T) => ReactNode` |  | What a card shows beside its handle: its label when left out. |
| `labels` | `SortableLabels` | required |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### KanbanColumn

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` |  |
| `title` | `string` |  |
| `items` | `ReadonlyArray<T>` |  |
