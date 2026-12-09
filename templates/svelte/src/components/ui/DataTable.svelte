<script lang="ts" module>
  export interface TableColumn<Row = Record<string, unknown>> {
    /** The field of a row shown in this column. */
    key: string
    label: string
    align?: 'start' | 'center' | 'end'
    /** Any CSS length. */
    width?: string
    /** Lets a click on the column's header sort the rows by it. */
    sortable?: boolean
    /** What the column sorts by when it is not the field itself: the bytes behind "4.2 MB", for instance. */
    sortValue?: (row: Row) => string | number | null | undefined
  }

  /** What the `cell` snippet is given to draw one cell. */
  export interface TableCell<Row> {
    /** The column's key. */
    key: string
    row: Row
    value: unknown
  }

  /** The column the rows are sorted by, and which way. */
  export interface TableSort {
    key: string
    direction: 'ascending' | 'descending'
  }
</script>

<script lang="ts" generics="Row extends Record<string, unknown>, Key extends keyof Row & string">
  // A table of rows under column headings, with a line of text when there are no rows. Past `maxHeight` the
  // rows scroll under the header, which stays in sight; a click on a sortable header sorts the rows by it, a
  // second click reverses the order. With `selectable`, a click or the arrow keys select a row (Page Up and
  // Down, Home and End too): the rows take one Tab stop. Each cell shows its field as text, or what the `cell`
  // snippet draws for it (an icon, a badge…).
  import { ArrowDown, ArrowUp, ArrowUpDown } from '@lucide/svelte'
  import type { Snippet } from 'svelte'
  import { currentLanguage, t } from '@/i18n/index.svelte'

  interface Props {
    columns: TableColumn<Row>[]
    rows: Row[]
    /** The field that tells one row from another. */
    rowKey: Key
    caption?: string
    emptyText?: string
    /** Past this height (any CSS length), the rows scroll under the header. */
    maxHeight?: string
    /** The column the rows are sorted by; null keeps the order of `rows`. */
    sort?: TableSort | null
    /** Lets a row be selected with a click or the arrow keys. */
    selectable?: boolean
    /** The `rowKey` value of the selected row. */
    selected?: Row[Key] | null
    /** A header changed the order. */
    onsort?: (sort: TableSort) => void
    /** A click or a key selected another row. */
    onselect?: (row: Row) => void
    /** Draws a cell; without it, each cell is its field as text. */
    cell?: Snippet<[TableCell<Row>]>
  }

  let {
    columns,
    rows,
    rowKey,
    caption,
    emptyText,
    maxHeight,
    sort = $bindable(null),
    selectable = false,
    selected = $bindable(null),
    onsort,
    onselect,
    cell,
  }: Props = $props()

  const id = $props.id()

  let body = $state<HTMLTableSectionElement>()
  let scroller = $state<HTMLDivElement>()
  // Rows brought into view stop below the header, not under it.
  let headHeight = $state(0)

  const collator = $derived(
    new Intl.Collator(currentLanguage(), { numeric: true, sensitivity: 'base' }),
  )

  const shown = $derived.by(() => {
    const order = sort
    const column = order
      ? columns.find((entry) => entry.key === order.key && entry.sortable)
      : undefined
    if (!order || !column) return rows
    const sign = order.direction === 'descending' ? -1 : 1
    const valueOf = (row: Row) => (column.sortValue ? column.sortValue(row) : row[column.key])
    return rows
      .map((row) => ({ row, value: valueOf(row) }))
      .sort((a, b) => compare(a.value, b.value, sign))
      .map((entry) => entry.row)
  })

  const selectedIndex = $derived(
    selectable && selected != null ? shown.findIndex((row) => row[rowKey] === selected) : -1,
  )
  // The row the Tab key lands on: the selected one, or the first.
  const tabIndex = $derived(selectedIndex >= 0 ? selectedIndex : 0)

  // Empty values go last whichever the direction; numbers compare as numbers, the rest as text in the
  // language of the app ("File 2" before "File 10").
  function compare(a: unknown, b: unknown, sign: number): number {
    const aEmpty = a === null || a === undefined || a === ''
    const bEmpty = b === null || b === undefined || b === ''
    if (aEmpty || bEmpty) return aEmpty === bEmpty ? 0 : aEmpty ? 1 : -1
    if (typeof a === 'number' && typeof b === 'number') return (a - b) * sign
    return collator.compare(String(a), String(b)) * sign
  }

  function sortBy(column: TableColumn<Row>) {
    const direction =
      sort?.key === column.key && sort.direction === 'ascending' ? 'descending' : 'ascending'
    sort = { key: column.key, direction }
    onsort?.(sort)
  }

  function rowElement(index: number) {
    return body?.querySelector<HTMLTableRowElement>(`tr[data-index="${index}"]`) ?? null
  }

  // A click gives the row the focus by itself (`focus` false), and a click on a control inside a cell leaves
  // the focus on the control; the keys move the focus here.
  function choose(index: number, focus: boolean) {
    const row = shown[index]
    if (!row) return
    if (row[rowKey] !== selected) {
      selected = row[rowKey]
      onselect?.(row)
    }
    if (!focus) return
    const element = rowElement(index)
    element?.focus({ preventScroll: true })
    element?.scrollIntoView({ block: 'nearest' })
  }

  function pageSize() {
    const first = rowElement(0)
    if (!first || !scroller) return 10
    return Math.max(1, Math.floor((scroller.clientHeight - headHeight) / first.offsetHeight))
  }

  function onRowKeydown(event: KeyboardEvent, index: number) {
    // Keys pressed on a control inside a cell stay with it.
    if (event.target !== event.currentTarget || event.altKey || event.metaKey) return
    const last = shown.length - 1
    let target: number
    switch (event.key) {
      case 'ArrowDown':
        target = Math.min(index + 1, last)
        break
      case 'ArrowUp':
        target = Math.max(index - 1, 0)
        break
      case 'PageDown':
        target = Math.min(index + pageSize(), last)
        break
      case 'PageUp':
        target = Math.max(index - pageSize(), 0)
        break
      case 'Home':
        target = 0
        break
      case 'End':
        target = last
        break
      case ' ':
      case 'Enter':
        target = index
        break
      default:
        return
    }
    event.preventDefault()
    choose(target, true)
  }
</script>

<div class="table-wrap">
  <div
    bind:this={scroller}
    class="table-scroll"
    style:max-height={maxHeight}
    style:scroll-padding-top="{headHeight}px"
  >
    <table
      class="table"
      class:table--selectable={selectable}
      role={selectable ? 'grid' : undefined}
      aria-readonly={selectable || undefined}
      aria-labelledby={caption ? `${id}-caption` : undefined}
    >
      <thead bind:clientHeight={headHeight}>
        <tr>
          {#each columns as column (column.key)}
            {@const direction =
              column.sortable && sort?.key === column.key ? sort.direction : undefined}
            <th
              scope="col"
              class:table__sortable={column.sortable}
              style:width={column.width}
              style:text-align={column.align}
              aria-sort={direction}
            >
              {#if column.sortable}
                <button
                  type="button"
                  class="table__sort"
                  class:table__sort--center={column.align === 'center'}
                  class:table__sort--end={column.align === 'end'}
                  onclick={() => sortBy(column)}
                >
                  <span>{column.label}</span>
                  <span
                    class="table__arrow"
                    class:table__arrow--idle={!direction}
                    aria-hidden="true"
                  >
                    {#if direction === 'ascending'}
                      <ArrowUp size={14} />
                    {:else if direction === 'descending'}
                      <ArrowDown size={14} />
                    {:else}
                      <ArrowUpDown size={14} />
                    {/if}
                  </span>
                </button>
              {:else}
                {column.label}
              {/if}
            </th>
          {/each}
        </tr>
      </thead>
      <tbody bind:this={body}>
        {#each shown as row, index (String(row[rowKey]))}
          <tr
            data-index={index}
            tabindex={selectable ? (index === tabIndex ? 0 : -1) : undefined}
            aria-selected={selectable ? index === selectedIndex : undefined}
            onclick={selectable ? () => choose(index, false) : undefined}
            onkeydown={selectable ? (event) => onRowKeydown(event, index) : undefined}
          >
            {#each columns as column (column.key)}
              <td style:text-align={column.align}>
                {#if cell}
                  {@render cell({ key: column.key, row, value: row[column.key] })}
                {:else}
                  {row[column.key]}
                {/if}
              </td>
            {/each}
          </tr>
        {/each}
        {#if rows.length === 0}
          <tr>
            <td class="table__empty" colspan={columns.length}
              >{emptyText ?? t('controls.table.empty')}</td
            >
          </tr>
        {/if}
      </tbody>
    </table>
  </div>
  {#if caption}
    <p id="{id}-caption" class="table__caption">{caption}</p>
  {/if}
</div>

<style>
  .table-wrap {
    overflow: hidden;
    border: 1px solid hsl(var(--line));
    border-radius: var(--radius);
    background: hsl(var(--nested));
  }

  .table-scroll {
    overflow: auto;
  }

  /* Separate borders: collapsed ones stay behind when the header sticks. */
  .table {
    width: 100%;
    border-collapse: separate;
    border-spacing: 0;
    font-size: 0.88rem;
  }

  .table__caption {
    padding: 10px 12px;
    border-top: 1px solid hsl(var(--line));
    margin: 0;
    color: hsl(var(--muted));
    font-size: 0.8rem;
  }

  th,
  td {
    padding: 9px 12px;
    text-align: start;
    vertical-align: middle;
  }

  /* The header stays at the top while the rows scroll: opaque, the tint over the table's own surface. */
  th {
    position: sticky;
    z-index: 1;
    top: 0;
    border-bottom: 1px solid hsl(var(--line));
    background: linear-gradient(hsl(var(--fg) / 4%), hsl(var(--fg) / 4%)), hsl(var(--nested));
    color: hsl(var(--muted));
    font-size: 0.8rem;
    font-weight: 600;
    white-space: nowrap;
  }

  th.table__sortable {
    padding: 0;
  }

  .table__sort {
    display: flex;
    width: 100%;
    align-items: center;
    padding: 9px 12px;
    border: 0;
    margin: 0;
    background: none;
    color: inherit;
    cursor: pointer;
    font: inherit;
    gap: 6px;
    text-align: inherit;
  }

  .table__sort--center {
    justify-content: center;
  }

  /* An end-aligned column keeps its label against the edge, the arrow before it. */
  .table__sort--end {
    flex-direction: row-reverse;
  }

  .table__sort:hover,
  th[aria-sort] .table__sort {
    color: hsl(var(--fg));
  }

  .table__sort:focus-visible {
    outline: 2px solid hsl(var(--accent) / 70%);
    outline-offset: -2px;
  }

  .table__arrow {
    display: inline-flex;
    flex: 0 0 auto;
  }

  .table__arrow--idle {
    opacity: 0.5;
  }

  .table__sort:hover .table__arrow--idle {
    opacity: 0.8;
  }

  tbody tr + tr td {
    border-top: 1px solid hsl(var(--line));
  }

  tbody tr:hover td {
    background: hsl(var(--fg) / 4%);
  }

  .table--selectable tbody tr {
    cursor: default;
    outline: none;
  }

  /* The selection: an accent tint and an accent bar at the start. */
  .table--selectable tbody tr[aria-selected='true'] td {
    background: hsl(var(--accent) / 18%);
  }

  .table--selectable tbody tr[aria-selected='true']:hover td {
    background: hsl(var(--accent) / 22%);
  }

  .table--selectable tbody tr[aria-selected='true'] td:first-child {
    box-shadow: inset 3px 0 0 hsl(var(--accent));
  }

  .table--selectable tbody tr:focus-visible {
    outline: 2px solid hsl(var(--accent) / 70%);
    outline-offset: -2px;
  }

  .table__empty {
    padding: 22px 12px;
    color: hsl(var(--muted));
    text-align: center;
  }

  .table__empty:hover {
    background: none;
  }
</style>
