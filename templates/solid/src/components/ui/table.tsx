// Rows and columns under a header that stays in sight while the rows scroll.
// A click on a column's header sorts the rows by it, a second click the
// other way. One row is chosen at a time, with the mouse or the arrow keys
// (Home and End go to the first and the last), and shows in the theme's
// accent. Kobalte has no table: a table of the page's own, as a grid.
import ArrowDownIcon from "lucide-solid/icons/arrow-down";
import ArrowUpIcon from "lucide-solid/icons/arrow-up";
import ChevronsUpDownIcon from "lucide-solid/icons/chevrons-up-down";
import { cn } from "cn";
import { createMemo, createSignal, For, type JSX, Match, Show, Switch } from "solid-js";

export interface TableColumn<Row> {
  /** The field of a row shown in this column. */
  readonly key: keyof Row & string;
  readonly label: string;
  readonly align?: "start" | "center" | "end";
  /** Any CSS length. */
  readonly width?: string;
  /** The rows can be sorted by this column, from its header. */
  readonly sortable?: boolean;
  /** What the column sorts by, when not the field itself: a size in bytes behind "2.4 MB". */
  readonly sortValue?: (row: Row) => string | number;
  /** Draws a cell; its value as text otherwise. */
  readonly cell?: (row: Row) => JSX.Element;
}

export interface TableSort {
  readonly key: string;
  readonly direction: "ascending" | "descending";
}

export interface TableLabels {
  /** Shown when there are no rows. */
  readonly empty: string;
}

const ALIGN = { start: "text-start", center: "text-center", end: "text-end" } as const;
const JUSTIFY = { start: "justify-start", center: "justify-center", end: "justify-end" } as const;

function Table<Row extends object>(props: {
  readonly columns: ReadonlyArray<TableColumn<Row>>;
  readonly rows: ReadonlyArray<Row>;
  /** The field that tells one row from another. */
  readonly rowKey: keyof Row & string;
  /** Names the table for a screen reader. */
  readonly label: string;
  /** The sort when the table appears; none keeps the rows' order. */
  readonly defaultSort?: TableSort;
  /** The row chosen when the table appears, by its key. */
  readonly defaultSelected?: string;
  readonly onSelect?: (key: string) => void;
  readonly labels: TableLabels;
  /** The table's frame; give it a height, such as `max-h-64`, for the rows to scroll under the header. */
  readonly class?: string;
}) {
  const [sort, setSort] = createSignal<TableSort | undefined>(props.defaultSort);
  const [selected, setSelected] = createSignal(props.defaultSelected);
  const keyOf = (row: Row) => String(row[props.rowKey]);

  const sorted = createMemo(() => {
    const by = sort();
    const column = props.columns.find((each) => each.key === by?.key);
    if (by === undefined || column === undefined) return props.rows;
    const value = (row: Row) => column.sortValue?.(row) ?? String(row[column.key] ?? "");
    // Words in the order of the interface's language, numbers by size.
    const collator = new Intl.Collator(document.documentElement.lang || undefined, {
      numeric: true,
    });
    const sign = by.direction === "ascending" ? 1 : -1;
    return [...props.rows].sort((a, b) => {
      const x = value(a);
      const y = value(b);
      return (
        sign *
        (typeof x === "number" && typeof y === "number"
          ? x - y
          : collator.compare(String(x), String(y)))
      );
    });
  });

  const sortBy = (key: string) =>
    setSort((current) => ({
      key,
      direction:
        current?.key === key && current.direction === "ascending" ? "descending" : "ascending",
    }));

  const choose = (key: string) => {
    setSelected(key);
    props.onSelect?.(key);
  };

  // The row that Tab reaches: the chosen one, or the first.
  const stop = () => {
    const rows = sorted();
    const key = selected();
    return rows.some((row) => keyOf(row) === key)
      ? key
      : rows[0] === undefined
        ? undefined
        : keyOf(rows[0]);
  };

  const move = (event: KeyboardEvent & { currentTarget: HTMLElement }) => {
    const rows = sorted();
    const at = rows.findIndex((row) => keyOf(row) === stop());
    const last = rows.length - 1;
    const to =
      event.key === "ArrowDown"
        ? Math.min(at + 1, last)
        : event.key === "ArrowUp"
          ? Math.max(at - 1, 0)
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : undefined;
    if (to === undefined || rows[to] === undefined) return;
    event.preventDefault();
    const key = keyOf(rows[to]);
    choose(key);
    event.currentTarget.querySelector<HTMLElement>(`[data-row="${CSS.escape(key)}"]`)?.focus();
  };

  return (
    <div
      data-slot="table"
      class={cn(
        "w-full overflow-auto rounded-lg border bg-background dark:bg-input/30",
        props.class,
      )}
    >
      <table
        role="grid"
        aria-label={props.label}
        class="w-full border-separate border-spacing-0 text-sm"
      >
        <thead>
          <tr>
            <For each={props.columns}>
              {(column) => (
                <th
                  scope="col"
                  aria-sort={sort()?.key === column.key ? sort()?.direction : undefined}
                  style={column.width === undefined ? undefined : { width: column.width }}
                  class={cn(
                    "sticky top-0 z-10 h-9 border-b bg-muted px-3 font-medium whitespace-nowrap text-muted-foreground",
                    ALIGN[column.align ?? "start"],
                  )}
                >
                  <Show when={column.sortable === true} fallback={column.label}>
                    <button
                      type="button"
                      onClick={() => sortBy(column.key)}
                      class={cn(
                        "-mx-1.5 inline-flex w-[calc(100%+0.75rem)] items-center gap-1 rounded-md px-1.5 py-1 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50",
                        JUSTIFY[column.align ?? "start"],
                      )}
                    >
                      {column.label}
                      <Switch
                        fallback={
                          <ChevronsUpDownIcon aria-hidden="true" class="size-3.5 opacity-50" />
                        }
                      >
                        <Match
                          when={sort()?.key === column.key && sort()?.direction === "ascending"}
                        >
                          <ArrowUpIcon aria-hidden="true" class="size-3.5 text-foreground" />
                        </Match>
                        <Match when={sort()?.key === column.key}>
                          <ArrowDownIcon aria-hidden="true" class="size-3.5 text-foreground" />
                        </Match>
                      </Switch>
                    </button>
                  </Show>
                </th>
              )}
            </For>
          </tr>
        </thead>
        <tbody onKeyDown={move}>
          <For each={sorted()}>
            {(row) => (
              <tr
                data-row={keyOf(row)}
                aria-selected={selected() === keyOf(row)}
                tabIndex={stop() === keyOf(row) ? 0 : -1}
                onClick={(event) => {
                  choose(keyOf(row));
                  event.currentTarget.focus();
                }}
                class="cursor-default outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset aria-selected:bg-primary/15 aria-selected:text-foreground aria-selected:[&>td:first-child]:shadow-[inset_3px_0_0_var(--color-primary)] [&:not(:last-child)>td]:border-b"
              >
                <For each={props.columns}>
                  {(column) => (
                    <td class={cn("px-3 py-2", ALIGN[column.align ?? "start"])}>
                      {column.cell === undefined ? String(row[column.key] ?? "") : column.cell(row)}
                    </td>
                  )}
                </For>
              </tr>
            )}
          </For>
          <Show when={props.rows.length === 0}>
            <tr>
              <td
                colSpan={props.columns.length}
                class="px-3 py-6 text-center text-muted-foreground"
              >
                {props.labels.empty}
              </td>
            </tr>
          </Show>
        </tbody>
      </table>
    </div>
  );
}

export { Table };
