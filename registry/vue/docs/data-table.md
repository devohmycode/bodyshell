# Data table

A table of rows and columns: a header row, columns aligned to the start, centre or end, an optional caption, and a line saying so when there are no rows. Any cell can show more than text. With a height limit, the rows scroll under a header that stays in sight. A sortable column sorts from its header (ascending, then descending), and a selectable table selects a row with the mouse or with the arrows, Home and End. After the catalogue of SIGMA-UI (MIT).

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/data-table`, or `npx create-bodyshell add data-table` in a project made by create-bodyshell
- **Import:** `import DataTable from '@/components/ui/bodyshell/DataTable.vue'`

## Example

```vue
<DataTable
  v-model:sort="fileSort"
  v-model:selected="selectedFile"
  :columns="columns"
  :rows="files"
  row-key="id"
  max-height="230px"
  selectable
  caption="Eight files, one of them failed. The header stays while the rows scroll."
>
  <template #cell-name="{ row }">
    <span class="display__file">
      <component :is="row.icon" :size="15" aria-hidden="true" />
      {{ row.name }}
    </span>
  </template>
  <template #cell-state="{ row }">
    <AppBadge :variant="STATES[row.state as keyof typeof STATES].variant">
      {{ STATES[row.state as keyof typeof STATES].label }}
    </AppBadge>
  </template>
</DataTable>
<p class="gallery-note">
  Selected: {{ selectedName }}. Click a row or use the arrows, Home and End; a column header sorts.
</p>
```

From [`templates/vue/src/pages/gallery/GalleryDisplay.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryDisplay.vue#L218), where it builds and runs; the names it uses without defining them come from that page.

## DataTable

Generic over `Row extends Record<string, unknown>`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `columns` | `TableColumn[]` | required |  |
| `rows` | `Row[]` | required |  |
| `rowKey` | `keyof Row & string` | required | The field that tells one row from another. |
| `caption` | `string` |  |  |
| `emptyText` | `string` |  |  |
| `maxHeight` | `string` |  | Any CSS length: past it, the rows scroll under the header. |
| `selectable` | `boolean` |  | Lets the mouse and the arrows select a row (`v-model:selected` holds its key). |
| `sort` (`v-model:sort`) | `TableSort \| null` | `null` | The column the rows are sorted by; none keeps the order of `rows`. |
| `selected` (`v-model:selected`) | `string \| number \| null` | `null` | The key of the selected row. |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:sort` | `value: TableSort \| null` |  |
| `update:selected` | `value: string \| number \| null` |  |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `cell-<column.key>` | `row, value` |  |

## Types

The same file exports them.

### TableColumn

| Field | Type | Description |
| --- | --- | --- |
| `key` | `string` | The field of a row shown in this column. |
| `label` | `string` |  |
| `align?` | `'start' \| 'center' \| 'end'` |  |
| `width?` | `string` | Any CSS length. |
| `sortable?` | `boolean` | Sorts from the column's header. |
| `sortBy?` | `string` | The field to sort by, when it is not the one shown (a size in bytes behind "4.2 MB"). |

### TableSort

| Field | Type | Description |
| --- | --- | --- |
| `key` | `string` |  |
| `direction` | `'ascending' \| 'descending'` |  |

## Texts

It reads the vue-i18n keys `controls.table.empty`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
