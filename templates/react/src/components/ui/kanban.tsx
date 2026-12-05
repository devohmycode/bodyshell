// A board of columns whose cards the user moves, within a column and from
// one to another, by dragging a handle or from the keyboard. Space lifts a
// card, the arrows move it (left and right change its column), Space drops
// it and Escape puts it back where it was. Each step is said aloud for
// screen readers.
import { cn } from "cn";
import { type ReactNode, useMemo } from "react";

import { inOrder } from "./lib/sortable.ts";
import { type SortableItem, type SortableLabels, SortHandle, SortStatus, useSortable } from "./sortable-list.tsx";

export interface KanbanColumn<T extends SortableItem> {
  readonly id: string;
  readonly title: string;
  readonly items: ReadonlyArray<T>;
}

function Kanban<T extends SortableItem>({
  columns,
  onColumnsChange,
  renderCard,
  labels,
  className,
}: {
  readonly columns: ReadonlyArray<KanbanColumn<T>>;
  /** The columns with their cards in their new places, after each move. */
  readonly onColumnsChange: (columns: KanbanColumn<T>[]) => void;
  /** What a card shows beside its handle: its label when left out. */
  readonly renderCard?: (card: T) => ReactNode;
  readonly labels: SortableLabels;
  readonly className?: string;
}) {
  const board = useMemo(
    () => columns.map((column) => ({ id: column.id, items: column.items.map((card) => card.id) })),
    [columns],
  );
  const cards = columns.flatMap((column) => column.items);
  const sortable = useSortable({
    columns: board,
    nameOf: (id) => cards.find((card) => card.id === id)?.label ?? id,
    columnName: (id) => columns.find((column) => column.id === id)?.title ?? id,
    onChange: (next) =>
      onColumnsChange(
        columns.map((column) => ({
          ...column,
          items: inOrder(cards, next.find((entry) => entry.id === column.id)?.items ?? [], (card) => card.id),
        })),
      ),
    labels,
  });
  return (
    <div
      ref={sortable.root}
      data-slot="kanban"
      className={cn("flex items-start gap-3 overflow-x-auto pb-1", className)}
    >
      {columns.map((column) => (
        <section
          key={column.id}
          data-sortable-column={column.id}
          aria-label={column.title}
          className="flex w-60 shrink-0 flex-col gap-2 rounded-xl border bg-muted/40 p-2"
        >
          <h3 className="flex items-center justify-between px-1 text-sm font-medium">
            {column.title}
            <span className="text-xs font-normal text-muted-foreground tabular-nums">{column.items.length}</span>
          </h3>
          <ul className="grid min-h-12 content-start gap-1.5">
            {column.items.map((card) => (
              <li
                key={card.id}
                data-sortable-item={card.id}
                data-lifted={sortable.lifted === card.id ? "" : undefined}
                className="flex items-start gap-1.5 rounded-lg border bg-card p-2 text-sm transition-shadow data-lifted:border-primary data-lifted:shadow-md"
              >
                <SortHandle sortable={sortable} item={card.id} />
                <div className="min-w-0 flex-1 pt-0.5">{renderCard === undefined ? card.label : renderCard(card)}</div>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <SortStatus sortable={sortable} />
    </div>
  );
}

export { Kanban };
