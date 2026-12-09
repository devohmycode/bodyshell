// What moves the items of a list or of a board, by pointer and by keyboard (SortableList.vue,
// KanbanBoard.vue): Space lifts an item, the arrows move it, Space drops it, Escape puts it back, and
// each step gives a sentence for screen readers. A row carries `data-sortable-item`, a column
// `data-sortable-column`, a handle `data-sortable-handle`.
import { computed, nextTick, onBeforeUnmount, ref, type Ref } from 'vue'
import { moveItem, placeAfter, placeOf, type SortColumn, sortMoveOf, type SortPlace } from './sortable'

/** What a list or a card needs to be moved: an id, and a name for its handle and what is said of it. */
export interface SortableItem {
  id: string
  label: string
}

/** What is said when an item is lifted, moved, dropped (in a column, on a board) or put back. */
export interface SortableTexts {
  lifted: (name: string, position: number, total: number) => string
  moved: (name: string, position: number, total: number, column?: string) => string
  dropped: (name: string, position: number, total: number, column?: string) => string
  canceled: (name: string) => string
}

export function useSortable(options: {
  /** The element that holds every column: the pointer finds the rows under it there. */
  root: Ref<HTMLElement | null>
  /** The board as it is now. */
  columns: () => SortColumn[]
  /** The name of an item, by its id. */
  nameOf: (item: string) => string
  /** The name of a column, said when the board has several. */
  columnName?: (column: string) => string
  /** Gets the board after each move. */
  onChange: (columns: SortColumn[]) => void
  texts: SortableTexts
}) {
  // The item being moved, the board when it was lifted, and whether the pointer holds it.
  const lifted = ref<{ item: string; origin: SortColumn[]; pointer: boolean } | null>(null)
  /** What was last said aloud. */
  const message = ref('')

  const handleOf = (item: string) =>
    options.root.value?.querySelector<HTMLElement>(`[data-sortable-handle="${CSS.escape(item)}"]`) ?? null

  function say(step: 'lifted' | 'moved' | 'dropped', item: string, board: SortColumn[]) {
    const place = placeOf(board, item)
    const column = board.find((entry) => entry.id === place?.column)
    if (place === null || column === undefined) return
    const beside = board.length > 1 ? options.columnName?.(column.id) : undefined
    const name = options.nameOf(item)
    message.value =
      step === 'lifted'
        ? options.texts.lifted(name, place.index + 1, column.items.length)
        : options.texts[step](name, place.index + 1, column.items.length, beside)
  }

  // A row that moves in the page loses the focus: its handle takes it back once it is drawn.
  async function refocus(item: string) {
    await nextTick()
    handleOf(item)?.focus()
  }

  function go(item: string, to: SortPlace, aloud: boolean) {
    const board = options.columns()
    const next = moveItem(board, item, to)
    if (next === board) return
    options.onChange(next)
    if (aloud) say('moved', item, next)
    void refocus(item)
  }

  function lift(item: string, pointer: boolean) {
    lifted.value = { item, origin: options.columns(), pointer }
    say('lifted', item, options.columns())
  }

  function drop(item: string) {
    unfollow()
    lifted.value = null
    say('dropped', item, options.columns())
  }

  // The pointer is followed on the window: a card that changes column is drawn anew, handle included.
  function follow(event: PointerEvent) {
    const held = lifted.value
    if (held === null || !held.pointer) return
    const board = options.columns()
    const under = document.elementFromPoint(event.clientX, event.clientY)
    const place = placeOf(board, held.item)
    if (under === null || place === null || options.root.value?.contains(under) !== true) return
    const row = under.closest<HTMLElement>('[data-sortable-item]')
    const other = row?.dataset.sortableItem
    if (row !== null && other !== undefined && other !== held.item) {
      const target = placeOf(board, other)
      if (target === null) return
      const box = row.getBoundingClientRect()
      const below = event.clientY > box.top + box.height / 2
      // In its column, the item takes the place of the row whose middle it has passed.
      if (target.column !== place.column)
        go(held.item, { column: target.column, index: target.index + (below ? 1 : 0) }, false)
      else if (target.index > place.index ? below : !below) go(held.item, target, false)
      return
    }
    // Over a column and none of its rows: the item goes to its end.
    const over = under.closest<HTMLElement>('[data-sortable-column]')?.dataset.sortableColumn
    const column = board.find((entry) => entry.id === over)
    if (row === null && column !== undefined && column.id !== place.column) {
      go(held.item, { column: column.id, index: column.items.length }, false)
    }
  }

  function release() {
    if (lifted.value !== null && lifted.value.pointer) drop(lifted.value.item)
  }

  function unfollow() {
    window.removeEventListener('pointermove', follow)
    window.removeEventListener('pointerup', release)
    window.removeEventListener('pointercancel', release)
  }

  onBeforeUnmount(unfollow)

  function onKeyDown(event: KeyboardEvent, item: string) {
    const held = lifted.value
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault()
      if (held?.item === item) drop(item)
      else lift(item, false)
      return
    }
    if (held === null || held.item !== item) return
    if (event.key === 'Escape') {
      // The key puts the item back: it does not also close what holds the list.
      event.preventDefault()
      event.stopPropagation()
      unfollow()
      options.onChange(held.origin)
      lifted.value = null
      message.value = options.texts.canceled(options.nameOf(item))
      void refocus(item)
      return
    }
    const move = sortMoveOf(event.key)
    const place = placeOf(options.columns(), item)
    if (move === undefined || place === null) return
    event.preventDefault()
    go(item, placeAfter(options.columns(), place, move), true)
  }

  function onPointerDown(event: PointerEvent, item: string) {
    if (event.button !== 0) return
    event.preventDefault()
    const handle = event.currentTarget as HTMLElement
    handle.focus()
    lift(item, true)
    window.addEventListener('pointermove', follow)
    window.addEventListener('pointerup', release)
    window.addEventListener('pointercancel', release)
  }

  function onBlur(item: string) {
    const held = lifted.value
    if (held === null || held.item !== item || held.pointer) return
    // Leaving the handle drops the item, unless the focus came back to it after a move.
    setTimeout(() => {
      if (document.activeElement !== handleOf(item) && lifted.value?.item === item) lifted.value = null
    })
  }

  return {
    /** The item being moved, or null. */
    lifted: computed(() => lifted.value?.item ?? null),
    message,
    onKeyDown,
    onPointerDown,
    onBlur,
  }
}
