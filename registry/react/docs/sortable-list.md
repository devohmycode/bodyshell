# Sortable list

A list whose items the user puts in order, by dragging a handle or from the keyboard: Space lifts an item, the arrows move it, Space drops it and Escape puts it back where it was. Each step is said aloud for screen readers. `useSortable`, the handle and the status serve a board of several columns too (kanban.tsx).

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/sortable-list`, or `npx create-bodyshell add sortable-list` in a project made by create-bodyshell
- **Import:** `import { SortHandle, SortStatus, SortableList } from "@/components/ui/bodyshell/sortable-list"`

## Example

```tsx
{/* Each item has an id and a label, which names its handle and what is said of its moves. */}
<SortableList
  items={relabel(chapters, texts.chapterItems)}
  onItemsChange={setChapters}
  label={texts.chapters}
  labels={t.ui.sortable}
  className="max-w-sm"
/>
```

From [`templates/react/src/pages/gallery/ControlsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/ControlsMore.tsx#L1076), where it builds and runs; the names it uses without defining them come from that page.

## SortHandle

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `sortable` | `Sortable` | required |  |
| `item` | `string` | required |  |
| `className` | `string` |  |  |

## SortStatus

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `sortable` | `Sortable` | required |  |

## SortableList

Generic over `T extends SortableItem`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `ReadonlyArray<T>` | required |  |
| `onItemsChange` | `(items: T[]) => void` | required | The items in their new order, after each move. |
| `renderItem` | `(item: T) => ReactNode` |  | What a row shows beside its handle: its label when left out. |
| `label` | `string` | required | Names the list. |
| `labels` | `SortableLabels` | required |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### SortableLabels

| Field | Type | Description |
| --- | --- | --- |
| `handle` | `(name: string) => string` | Names the handle of an item: "Move Chapter 2". |
| `instructions` | `string` | How to use a handle, read after its name. |
| `lifted` | `(name: string, position: number, total: number) => string` | What is said when an item is lifted, moved, dropped (in a column, on a board) or put back. |
| `moved` | `(name: string, position: number, total: number, column?: string) => string` |  |
| `dropped` | `(name: string, position: number, total: number, column?: string) => string` |  |
| `canceled` | `(name: string) => string` |  |

### SortableItem

What a list or a card needs to be moved: an id, and a name for its handle and what is said of it.

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` |  |
| `label` | `string` |  |

### Sortable

What `useSortable` gives the handles and the status of a list or a board.

| Field | Type | Description |
| --- | --- | --- |
| `root` | `RefObject<HTMLDivElement \| null>` | Goes on the element that holds every column: the pointer finds the rows under it there. |
| `lifted` | `string \| null` | The item being moved, or null. |
| `message` | `string` | What was last said aloud. |
| `instructions` | `string` | The id of the instructions' element. |
| `labels` | `SortableLabels` |  |
| `nameOf` | `(item: string) => string` |  |
| `onKeyDown` | `(event: KeyboardEvent, item: string) => void` |  |
| `onPointerDown` | `(event: PointerEvent<HTMLElement>, item: string) => void` |  |
| `onBlur` | `(item: string) => void` |  |

## Texts

Its `labels` property takes `handle`, `instructions`, `lifted`, `moved`, `dropped`, `canceled`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
