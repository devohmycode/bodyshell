# Data table

A table of rows under column headings, with a line of text when there are no rows. Past `maxHeight` the rows scroll under the header, which stays in sight; a click on a sortable header sorts the rows by it, a second click reverses the order. With `selectable`, a click or the arrow keys select a row (Page Up and Down, Home and End too): the rows take one Tab stop. Each cell shows its field as text, or what the `cell` snippet draws for it (an icon, a badge…).

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/data-table.json`, or `npx create-bodyshell add data-table` in a project made by create-bodyshell
- **Import:** `import DataTable from '$lib/components/ui/bodyshell/DataTable.svelte'`

## Example

```svelte
<DataTable
  {columns}
  rows={files}
  rowKey="id"
  caption="Twelve files: a header sorts them, a click or the arrow keys select one."
  maxHeight="236px"
  selectable
  bind:selected={selectedFile}
>
  {#snippet cell({ key, row, value })}
    {#if key === 'name'}
      <span class="display__file">
        <row.icon size={15} aria-hidden="true" />
        {row.name}
      </span>
    {:else if key === 'state'}
      <AppBadge variant={STATES[row.state].variant}>
        {STATES[row.state].label}
      </AppBadge>
    {:else if key === 'size'}
      {formatSize(row.size)}
    {:else}
      {value}
    {/if}
  {/snippet}
</DataTable>
```

From [`templates/svelte/src/pages/gallery/GalleryDisplay.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryDisplay.svelte#L187), where it builds and runs; the names it uses without defining them come from that page.

## DataTable

Generic over `Row extends Record<string, unknown>, Key extends keyof Row & string`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `columns` | `TableColumn<Row>[]` | required |  |
| `rows` | `Row[]` | required |  |
| `rowKey` | `Key` | required | The field that tells one row from another. |
| `caption` | `string` |  |  |
| `emptyText` | `string` |  |  |
| `maxHeight` | `string` |  | Past this height (any CSS length), the rows scroll under the header. |
| `sort` (`bind:sort`) | `TableSort \| null` | `null` | The column the rows are sorted by; null keeps the order of `rows`. |
| `selectable` | `boolean` | `false` | Lets a row be selected with a click or the arrow keys. |
| `selected` (`bind:selected`) | `Row[Key] \| null` | `null` | The `rowKey` value of the selected row. |
| `onsort` | `(sort: TableSort) => void` |  | A header changed the order. |
| `onselect` | `(row: Row) => void` |  | A click or a key selected another row. |
| `cell` | `Snippet<[TableCell<Row>]>` |  | Draws a cell; without it, each cell is its field as text. |

## Types

The same file exports them.

### TableColumn

| Field | Type | Description |
| --- | --- | --- |
| `key` | `string` | The field of a row shown in this column. |
| `label` | `string` |  |
| `align?` | `'start' \| 'center' \| 'end'` |  |
| `width?` | `string` | Any CSS length. |
| `sortable?` | `boolean` | Lets a click on the column's header sort the rows by it. |
| `sortValue?` | `(row: Row) => string \| number \| null \| undefined` | What the column sorts by when it is not the field itself: the bytes behind "4.2 MB", for instance. |

### TableCell

What the `cell` snippet is given to draw one cell.

| Field | Type | Description |
| --- | --- | --- |
| `key` | `string` | The column's key. |
| `row` | `Row` |  |
| `value` | `unknown` |  |

### TableSort

The column the rows are sorted by, and which way.

| Field | Type | Description |
| --- | --- | --- |
| `key` | `string` |  |
| `direction` | `'ascending' \| 'descending'` |  |

## Texts

It reads the message keys `controls.table.empty`. The registry publishes them, in English and French, in `$lib/components/ui/bodyshell/shared/i18n.svelte.ts`; `setBodyshellLanguage('fr')` from that file switches them.
