// A list whose items the user puts in order, by dragging a handle or from
// the keyboard: Space lifts an item, the arrows move it, Space drops it and
// Escape puts it back where it was. Each step is said aloud for screen
// readers. `useSortable`, the handle and the status serve a board of several
// columns too (kanban.tsx).
import { cn } from "cn";
import { GripVerticalIcon } from "lucide-react";
import {
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { inOrder, moveItem, placeAfter, placeOf, type SortColumn, sortMoveOf, type SortPlace } from "./lib/sortable.ts";

export interface SortableLabels {
  /** Names the handle of an item: "Move Chapter 2". */
  readonly handle: (name: string) => string;
  /** How to use a handle, read after its name. */
  readonly instructions: string;
  /** What is said when an item is lifted, moved, dropped (in a column, on a board) or put back. */
  readonly lifted: (name: string, position: number, total: number) => string;
  readonly moved: (name: string, position: number, total: number, column?: string) => string;
  readonly dropped: (name: string, position: number, total: number, column?: string) => string;
  readonly canceled: (name: string) => string;
}

/** What a list or a card needs to be moved: an id, and a name for its handle and what is said of it. */
export interface SortableItem {
  readonly id: string;
  readonly label: string;
}

/** What `useSortable` gives the handles and the status of a list or a board. */
export interface Sortable {
  /** Goes on the element that holds every column: the pointer finds the rows under it there. */
  readonly root: RefObject<HTMLDivElement | null>;
  /** The item being moved, or null. */
  readonly lifted: string | null;
  /** What was last said aloud. */
  readonly message: string;
  /** The id of the instructions' element. */
  readonly instructions: string;
  readonly labels: SortableLabels;
  readonly nameOf: (item: string) => string;
  readonly onKeyDown: (event: KeyboardEvent, item: string) => void;
  readonly onPointerDown: (event: PointerEvent<HTMLElement>, item: string) => void;
  readonly onBlur: (item: string) => void;
}

/**
 * Moves the items of a board, by pointer and by keyboard. A row carries
 * `data-sortable-item`, a column `data-sortable-column`, a handle comes from
 * `SortHandle`; `onChange` gets the board after each move.
 */
export function useSortable({
  columns,
  nameOf,
  columnName,
  onChange,
  labels,
}: {
  readonly columns: ReadonlyArray<SortColumn>;
  /** The name of an item, by its id. */
  readonly nameOf: (item: string) => string;
  /** The name of a column, said when the board has several. */
  readonly columnName?: (column: string) => string;
  readonly onChange: (columns: ReadonlyArray<SortColumn>) => void;
  readonly labels: SortableLabels;
}): Sortable {
  const root = useRef<HTMLDivElement>(null);
  // The item being moved, the board when it was lifted, and whether the pointer holds it.
  const [lifted, setLifted] = useState<{
    readonly item: string;
    readonly origin: ReadonlyArray<SortColumn>;
    readonly pointer: boolean;
  } | null>(null);
  const [message, setMessage] = useState("");
  const instructions = useId();
  const handleOf = (item: string) =>
    root.current?.querySelector<HTMLElement>(`[data-sortable-handle="${CSS.escape(item)}"]`) ?? null;

  const say = (step: "lifted" | "moved" | "dropped", item: string, board: ReadonlyArray<SortColumn>) => {
    const place = placeOf(board, item);
    const column = board.find((entry) => entry.id === place?.column);
    if (place === null || column === undefined) return;
    const beside = board.length > 1 ? columnName?.(column.id) : undefined;
    const position = place.index + 1;
    setMessage(
      step === "lifted"
        ? labels.lifted(nameOf(item), position, column.items.length)
        : labels[step](nameOf(item), position, column.items.length, beside),
    );
  };
  const lift = (item: string, pointer: boolean) => {
    setLifted({ item, origin: columns, pointer });
    say("lifted", item, columns);
  };
  const drop = (item: string) => {
    setLifted(null);
    say("dropped", item, columns);
  };
  const go = (item: string, to: SortPlace, aloud: boolean) => {
    const next = moveItem(columns, item, to);
    if (next === columns) return;
    onChange(next);
    if (aloud) say("moved", item, next);
  };

  // A row that moves in the page loses the focus: its handle takes it back.
  const held = lifted?.item ?? null;
  useLayoutEffect(() => {
    if (held !== null)
      root.current?.querySelector<HTMLElement>(`[data-sortable-handle="${CSS.escape(held)}"]`)?.focus();
  }, [columns, held]);

  // The pointer is followed on the window: a card that changes column is drawn anew, handle included.
  useEffect(() => {
    if (lifted === null || !lifted.pointer) return undefined;
    const item = lifted.item;
    const follow = (event: globalThis.PointerEvent) => {
      const under = document.elementFromPoint(event.clientX, event.clientY);
      const place = placeOf(columns, item);
      if (under === null || place === null || root.current?.contains(under) !== true) return;
      const row = under.closest<HTMLElement>("[data-sortable-item]");
      const other = row?.dataset["sortableItem"];
      if (row !== null && other !== undefined && other !== item) {
        const target = placeOf(columns, other);
        if (target === null) return;
        const box = row.getBoundingClientRect();
        const below = event.clientY > box.top + box.height / 2;
        // In its column, the item takes the place of the row whose middle it has passed.
        if (target.column !== place.column)
          go(item, { column: target.column, index: target.index + (below ? 1 : 0) }, false);
        else if (target.index > place.index ? below : !below) go(item, target, false);
        return;
      }
      // Over a column and none of its rows: the item goes to its end.
      const over = under.closest<HTMLElement>("[data-sortable-column]")?.dataset["sortableColumn"];
      const column = columns.find((entry) => entry.id === over);
      if (row === null && column !== undefined && column.id !== place.column) {
        go(item, { column: column.id, index: column.items.length }, false);
      }
    };
    const release = () => drop(item);
    window.addEventListener("pointermove", follow);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    return () => {
      window.removeEventListener("pointermove", follow);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
    };
  });

  return {
    root,
    lifted: held,
    message,
    instructions,
    labels,
    nameOf,
    onKeyDown: (event, item) => {
      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        if (held === item) drop(item);
        else lift(item, false);
        return;
      }
      if (lifted === null || held !== item) return;
      if (event.key === "Escape") {
        // The key puts the item back: it does not also close what holds the list.
        event.preventDefault();
        event.stopPropagation();
        onChange(lifted.origin);
        setLifted(null);
        setMessage(labels.canceled(nameOf(item)));
        return;
      }
      const move = sortMoveOf(event.key);
      const place = placeOf(columns, item);
      if (move === undefined || place === null) return;
      event.preventDefault();
      go(item, placeAfter(columns, place, move), true);
    },
    onPointerDown: (event, item) => {
      if (event.button !== 0) return;
      event.preventDefault();
      event.currentTarget.focus();
      lift(item, true);
    },
    onBlur: (item) => {
      if (lifted === null || held !== item || lifted.pointer) return;
      // Leaving the handle drops the item, unless the focus came back to it after a move.
      setTimeout(() => {
        if (document.activeElement !== handleOf(item)) setLifted((now) => (now?.item === item ? null : now));
      });
    },
  };
}

/** The handle of an item: what the pointer drags and the keyboard lifts. */
function SortHandle({
  sortable,
  item,
  className,
}: {
  readonly sortable: Sortable;
  readonly item: string;
  readonly className?: string;
}) {
  return (
    <button
      type="button"
      data-sortable-handle={item}
      aria-label={sortable.labels.handle(sortable.nameOf(item))}
      aria-describedby={sortable.instructions}
      aria-pressed={sortable.lifted === item}
      onKeyDown={(event) => sortable.onKeyDown(event, item)}
      onPointerDown={(event) => sortable.onPointerDown(event, item)}
      onBlur={() => sortable.onBlur(item)}
      className={cn(
        "flex size-6 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:cursor-grabbing aria-pressed:bg-primary aria-pressed:text-primary-foreground",
        className,
      )}
    >
      <GripVerticalIcon aria-hidden className="size-4" />
    </button>
  );
}

/** What screen readers hear: how to use a handle, and each step of a move. */
function SortStatus({ sortable }: { readonly sortable: Sortable }) {
  return (
    <>
      <span id={sortable.instructions} hidden>
        {sortable.labels.instructions}
      </span>
      <span aria-live="assertive" className="sr-only">
        {sortable.message}
      </span>
    </>
  );
}

function SortableList<T extends SortableItem>({
  items,
  onItemsChange,
  renderItem,
  label,
  labels,
  className,
}: {
  readonly items: ReadonlyArray<T>;
  /** The items in their new order, after each move. */
  readonly onItemsChange: (items: T[]) => void;
  /** What a row shows beside its handle: its label when left out. */
  readonly renderItem?: (item: T) => ReactNode;
  /** Names the list. */
  readonly label: string;
  readonly labels: SortableLabels;
  readonly className?: string;
}) {
  const columns = useMemo(() => [{ id: "list", items: items.map((item) => item.id) }], [items]);
  const sortable = useSortable({
    columns,
    nameOf: (id) => items.find((item) => item.id === id)?.label ?? id,
    onChange: (next) => onItemsChange(inOrder(items, next[0]?.items ?? [], (item) => item.id)),
    labels,
  });
  return (
    <div ref={sortable.root} data-slot="sortable-list" className={className}>
      <ul aria-label={label} data-sortable-column="list" className="grid gap-1.5">
        {items.map((item) => (
          <li
            key={item.id}
            data-sortable-item={item.id}
            data-lifted={sortable.lifted === item.id ? "" : undefined}
            className="flex items-center gap-2 rounded-lg border bg-card px-2 py-1.5 text-sm transition-shadow data-lifted:border-primary data-lifted:shadow-md"
          >
            <SortHandle sortable={sortable} item={item.id} />
            <div className="min-w-0 flex-1">{renderItem === undefined ? item.label : renderItem(item)}</div>
          </li>
        ))}
      </ul>
      <SortStatus sortable={sortable} />
    </div>
  );
}

export { SortableList, SortHandle, SortStatus };
