# Data table

A table of rows and columns under a header row: columns aligned to the start, centre or end, an optional caption, and a line saying so when there are no rows. A column can draw its cells with more than text. Given a `max-h-*` class, the rows scroll under a header that stays in sight. A `sortable` column sorts the rows from its header, ascending then descending; `selectable` lets the mouse and the arrows select one row, on the grid pattern of WAI-ARIA, with one tab stop for the table. After the DataTable of the Bodyshell Vue template.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/data-table`, or `npx create-bodyshell add data-table` in a project made by create-bodyshell
- **Import:** `import { DataTable } from "@/components/ui/bodyshell/data-table"`

## Example

```tsx
<Caption>
  A header sorts the rows, up then down. A click, the arrows, Home or End select a row; Enter or a double
  click opens it; up from the first row reaches the headers. Selected: {name(member) ?? "none"}.
  {opened === undefined ? "" : ` Opened: ${name(opened)}.`}
</Caption>
<DataTable
  columns={COLUMNS}
  rows={MEMBERS}
  rowKey="id"
  caption="The members of the team"
  labels={t.ui.table}
  selectable
  selectedKey={member}
  onSelectedKeyChange={setMember}
  onOpen={setOpened}
  className="max-h-64"
/>
<DataTable columns={COLUMNS.slice(0, 3)} rows={MEMBERS.slice(0, 3)} rowKey="id" labels={t.ui.table} />
<DataTable columns={COLUMNS} rows={[]} rowKey="id" labels={t.ui.table} />
```

From [`templates/react/src/pages/gallery/ControlsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/ControlsMore.tsx#L447), where it builds and runs; the names it uses without defining them come from that page.

## DataTable

Generic over `Row extends object`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `columns` | `ReadonlyArray<TableColumn<Row>>` | required |  |
| `rows` | `ReadonlyArray<Row>` | required |  |
| `rowKey` | `keyof Row & string` | required | The field that tells one row from another. |
| `caption` | `string` |  |  |
| `label` | `string` |  | Names the table for a screen reader when it has no caption. |
| `emptyText` | `string` |  | In place of the empty line of `labels`. |
| `labels` | `DataTableLabels` | required |  |
| `sort` | `TableSort \| null` |  | The sort, held by the app; the table holds its own otherwise. |
| `defaultSort` | `TableSort \| null` | `null` |  |
| `onSortChange` | `(sort: TableSort) => void` |  | Called when a header is pressed; the table sorts the rows itself. |
| `selectable` | `boolean` | `false` | One row can be selected: a click, the arrows, Home, End or Space select it. Suits rows of text: a control in a cell is not reached with the arrows. |
| `selectedKey` | `string \| null` |  | The key (`rowKey`) of the selected row, held by the app; the table holds its own otherwise. |
| `defaultSelectedKey` | `string \| null` | `null` |  |
| `onSelectedKeyChange` | `(key: string) => void` |  |  |
| `onOpen` | `(key: string) => void` |  | Called with a row's key on Enter or a double click, in a selectable table. |
| `className` | `string` |  | Give it a `max-h-*` and the rows scroll under the header. |

## Types

The same file exports them.

### TableColumn

| Field | Type | Description |
| --- | --- | --- |
| `key` | `keyof Row & string` | The field of a row shown in this column. |
| `label` | `string` |  |
| `align?` | `"start" \| "center" \| "end"` |  |
| `width?` | `string` | Any CSS length. |
| `cell?` | `(row: Row) => ReactNode` | Draws a cell; its value as text otherwise. |
| `sortable?` | `boolean` | Its header sorts the rows by this column. |
| `compare?` | `(a: Row, b: Row) => number` | How two rows compare in this column, below zero when `a` comes first. By default numbers by size, dates by time, and text in reading order, with the numbers in it read as numbers ("item 2" before "item 10"). |

### TableSort

The column the rows are sorted by, and which way.

| Field | Type | Description |
| --- | --- | --- |
| `key` | `string` |  |
| `direction` | `"ascending" \| "descending"` |  |

### DataTableLabels

| Field | Type | Description |
| --- | --- | --- |
| `empty` | `string` | Shown when there are no rows. |

## Texts

Its `labels` property takes `empty`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
