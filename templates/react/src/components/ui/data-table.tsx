// A table of rows and columns under a header row: columns aligned to the
// start, centre or end, an optional caption, and a line saying so when there
// are no rows. A column can draw its cells with more than text. Given a
// `max-h-*` class, the rows scroll under a header that stays in sight. A
// `sortable` column sorts the rows from its header, ascending then
// descending; `selectable` lets the mouse and the arrows select one row, on
// the grid pattern of WAI-ARIA, with one tab stop for the table. After the
// DataTable of the Bodyshell Vue template.
import { cn } from "cn";
import { ArrowDownIcon, ArrowUpIcon, ChevronsUpDownIcon } from "lucide-react";
import { type KeyboardEvent, type ReactNode, useId, useRef, useState } from "react";

export interface TableColumn<Row> {
  /** The field of a row shown in this column. */
  readonly key: keyof Row & string;
  readonly label: string;
  readonly align?: "start" | "center" | "end";
  /** Any CSS length. */
  readonly width?: string;
  /** Draws a cell; its value as text otherwise. */
  readonly cell?: (row: Row) => ReactNode;
  /** Its header sorts the rows by this column. */
  readonly sortable?: boolean;
  /**
   * How two rows compare in this column, below zero when `a` comes first. By
   * default numbers by size, dates by time, and text in reading order, with the
   * numbers in it read as numbers ("item 2" before "item 10").
   */
  readonly compare?: (a: Row, b: Row) => number;
}

/** The column the rows are sorted by, and which way. */
export interface TableSort {
  readonly key: string;
  readonly direction: "ascending" | "descending";
}

export interface DataTableLabels {
  /** Shown when there are no rows. */
  readonly empty: string;
}

const ALIGN = { start: "text-start", center: "text-center", end: "text-end" } as const;

// Empty values go last; text compares whatever its case and accents.
function compareValues(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (a === undefined || a === null || a === "") return 1;
  if (b === undefined || b === null || b === "") return -1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (typeof a === "boolean" && typeof b === "boolean") return Number(a) - Number(b);
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: "base" });
}

/** Where the focus is in a selectable table: a sortable header or a row, by its key. */
type Spot = { readonly area: "head" | "body"; readonly key: string };

function DataTable<Row extends object>({
  columns,
  rows,
  rowKey,
  caption,
  label,
  emptyText,
  labels,
  sort: sortProp,
  defaultSort = null,
  onSortChange,
  selectable = false,
  selectedKey: selectedKeyProp,
  defaultSelectedKey = null,
  onSelectedKeyChange,
  onOpen,
  className,
}: {
  readonly columns: ReadonlyArray<TableColumn<Row>>;
  readonly rows: ReadonlyArray<Row>;
  /** The field that tells one row from another. */
  readonly rowKey: keyof Row & string;
  readonly caption?: string;
  /** Names the table for a screen reader when it has no caption. */
  readonly label?: string;
  /** In place of the empty line of `labels`. */
  readonly emptyText?: string;
  readonly labels: DataTableLabels;
  /** The sort, held by the app; the table holds its own otherwise. */
  readonly sort?: TableSort | null;
  readonly defaultSort?: TableSort | null;
  /** Called when a header is pressed; the table sorts the rows itself. */
  readonly onSortChange?: (sort: TableSort) => void;
  /**
   * One row can be selected: a click, the arrows, Home, End or Space select it.
   * Suits rows of text: a control in a cell is not reached with the arrows.
   */
  readonly selectable?: boolean;
  /** The key (`rowKey`) of the selected row, held by the app; the table holds its own otherwise. */
  readonly selectedKey?: string | null;
  readonly defaultSelectedKey?: string | null;
  readonly onSelectedKeyChange?: (key: string) => void;
  /** Called with a row's key on Enter or a double click, in a selectable table. */
  readonly onOpen?: (key: string) => void;
  /** Give it a `max-h-*` and the rows scroll under the header. */
  readonly className?: string;
}) {
  const captionId = useId();
  const keyOf = (row: Row): string => String(row[rowKey]);

  const [ownSort, setOwnSort] = useState<TableSort | null>(defaultSort);
  const sort = sortProp === undefined ? ownSort : sortProp;
  const sortColumn = sort === null ? undefined : columns.find((column) => column.sortable && column.key === sort.key);
  const shown =
    sort === null || sortColumn === undefined
      ? rows
      : [...rows].sort((a, b) => {
          const order = sortColumn.compare?.(a, b) ?? compareValues(a[sortColumn.key], b[sortColumn.key]);
          return sort.direction === "ascending" ? order : -order;
        });
  const sortBy = (key: string): void => {
    const next: TableSort = {
      key,
      direction: sort?.key === key && sort.direction === "ascending" ? "descending" : "ascending",
    };
    if (sortProp === undefined) setOwnSort(next);
    onSortChange?.(next);
  };

  const [ownSelected, setOwnSelected] = useState<string | null>(defaultSelectedKey);
  const selectedKey = selectedKeyProp === undefined ? ownSelected : selectedKeyProp;
  const select = (key: string): void => {
    if (key === selectedKey) return;
    if (selectedKeyProp === undefined) setOwnSelected(key);
    onSelectedKeyChange?.(key);
  };

  // The one tab stop of a selectable table: the header or row last moved to,
  // else the selected row, else the first row, else the first sortable header.
  const heads: ReadonlyArray<string> = columns.filter((column) => column.sortable).map((column) => column.key);
  const [spot, setSpot] = useState<Spot | undefined>(undefined);
  const indexOf = (key: string | null | undefined): number =>
    key === null || key === undefined ? -1 : shown.findIndex((row) => keyOf(row) === key);
  const spotRow = spot?.area === "body" ? indexOf(spot.key) : -1;
  const selectedRow = indexOf(selectedKey);
  const currentRow = spotRow >= 0 ? spotRow : selectedRow >= 0 ? selectedRow : shown.length > 0 ? 0 : -1;
  const currentHead =
    spot?.area === "head" && heads.includes(spot.key) ? spot.key : currentRow < 0 ? heads[0] : undefined;
  const elements = useRef(new Map<string, HTMLElement>());
  const keep = (id: string) => (element: HTMLElement | null) => {
    if (element === null) elements.current.delete(id);
    else elements.current.set(id, element);
  };

  // The header the arrows went up to last, to go back to it.
  const lastHead = useRef<string | undefined>(undefined);
  const focusHead = (key: string | undefined): void => {
    if (key === undefined) return;
    setSpot({ area: "head", key });
    elements.current.get(`head:${key}`)?.focus();
  };
  // The row scrolls into view under the header.
  const focusRow = (index: number): string | undefined => {
    const row = shown[index];
    if (row === undefined) return undefined;
    const key = keyOf(row);
    setSpot({ area: "body", key });
    const element = elements.current.get(`row:${key}`);
    element?.focus({ preventScroll: true });
    element?.scrollIntoView({ block: "nearest" });
    return key;
  };
  // The arrows select the row they move to.
  const moveTo = (index: number): void => {
    const key = focusRow(index);
    if (key !== undefined) select(key);
  };

  const onRowKeyDown = (event: KeyboardEvent<HTMLTableRowElement>, index: number): void => {
    if (event.target !== event.currentTarget) return;
    const key = keyOf(shown[index]!);
    let handled = true;
    if (event.key === "ArrowDown") moveTo(index + 1);
    else if (event.key === "ArrowUp") {
      if (index > 0) moveTo(index - 1);
      else focusHead(heads.find((head) => head === lastHead.current) ?? heads[0]);
    } else if (event.key === "Home") moveTo(0);
    else if (event.key === "End") moveTo(shown.length - 1);
    else if (event.key === " ") select(key);
    else if (event.key === "Enter") onOpen?.(key);
    else handled = false;
    if (handled) event.preventDefault();
  };

  const onHeadKeyDown = (event: KeyboardEvent<HTMLButtonElement>, key: string): void => {
    const at = heads.indexOf(key);
    let handled = true;
    if (event.key === "ArrowRight") focusHead(heads[at + 1]);
    else if (event.key === "ArrowLeft") focusHead(heads[at - 1]);
    else if (event.key === "Home") focusHead(heads[0]);
    else if (event.key === "End") focusHead(heads[heads.length - 1]);
    else if (event.key === "ArrowDown") focusRow(currentRow);
    else handled = false;
    if (handled) event.preventDefault();
  };

  return (
    <div
      data-slot="data-table"
      // Room for the header when a row scrolls into view.
      className={cn("w-full scroll-pt-10 overflow-auto rounded-lg border", className)}
    >
      <table
        role={selectable ? "grid" : undefined}
        aria-labelledby={caption === undefined ? undefined : captionId}
        aria-label={caption === undefined ? label : undefined}
        // Separate borders: collapsed ones would not move with the header.
        className="w-full border-separate border-spacing-0 text-sm"
      >
        {caption === undefined ? null : (
          <caption
            id={captionId}
            className="caption-bottom border-t px-3 py-2 text-left text-xs text-muted-foreground"
          >
            {caption}
          </caption>
        )}
        <thead>
          <tr>
            {columns.map((column) => {
              const sorted = column.sortable && sort?.key === column.key ? sort.direction : undefined;
              const SortIcon =
                sorted === "ascending" ? ArrowUpIcon : sorted === "descending" ? ArrowDownIcon : ChevronsUpDownIcon;
              return (
                <th
                  key={column.key}
                  scope="col"
                  aria-sort={sorted}
                  style={column.width === undefined ? undefined : { width: column.width }}
                  className={cn(
                    // Opaque and blurred, so that the rows passing under it do not show through.
                    "sticky top-0 z-10 h-9 border-b bg-muted px-3 font-medium whitespace-nowrap text-muted-foreground backdrop-blur-md",
                    ALIGN[column.align ?? "start"],
                  )}
                >
                  {column.sortable ? (
                    <button
                      type="button"
                      ref={keep(`head:${column.key}`)}
                      tabIndex={selectable ? (column.key === currentHead ? 0 : -1) : undefined}
                      onClick={() => sortBy(column.key)}
                      onFocus={() => {
                        lastHead.current = column.key;
                        setSpot({ area: "head", key: column.key });
                      }}
                      onKeyDown={selectable ? (event) => onHeadKeyDown(event, column.key) : undefined}
                      className={cn(
                        "-mx-1.5 inline-flex items-center gap-1 rounded-md px-1.5 py-1 font-medium outline-none hover:bg-foreground/5 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50",
                        column.align === "end" && "flex-row-reverse",
                        sorted !== undefined && "text-foreground",
                      )}
                    >
                      {column.label}
                      <SortIcon aria-hidden className={cn("size-3.5 shrink-0", sorted === undefined && "opacity-50")} />
                    </button>
                  ) : (
                    column.label
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="[&>tr+tr>td]:border-t">
          {shown.map((row, index) => {
            const key = keyOf(row);
            const isSelected = selectable && key === selectedKey;
            return (
              <tr
                key={key}
                ref={selectable ? keep(`row:${key}`) : undefined}
                aria-selected={selectable ? isSelected : undefined}
                data-selected={isSelected || undefined}
                tabIndex={selectable ? (index === currentRow && currentHead === undefined ? 0 : -1) : undefined}
                onClick={
                  selectable
                    ? () => {
                        setSpot({ area: "body", key });
                        select(key);
                      }
                    : undefined
                }
                onDoubleClick={selectable && onOpen !== undefined ? () => onOpen(key) : undefined}
                onFocus={selectable ? () => setSpot({ area: "body", key }) : undefined}
                onKeyDown={selectable ? (event) => onRowKeyDown(event, index) : undefined}
                className={cn(
                  "transition-colors hover:bg-muted/40",
                  selectable &&
                    "cursor-default outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset",
                  isSelected && "bg-primary/12 hover:bg-primary/18 [&>td:first-child]:shadow-[inset_3px_0_0_var(--color-primary)]",
                )}
              >
                {columns.map((column) => (
                  <td
                    key={column.key}
                    role={selectable ? "gridcell" : undefined}
                    className={cn("px-3 py-2", ALIGN[column.align ?? "start"])}
                  >
                    {column.cell === undefined ? String(row[column.key] ?? "") : column.cell(row)}
                  </td>
                ))}
              </tr>
            );
          })}
          {shown.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length}
                role={selectable ? "gridcell" : undefined}
                className="px-3 py-6 text-center text-muted-foreground"
              >
                {emptyText ?? labels.empty}
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </div>
  );
}

export { DataTable };
