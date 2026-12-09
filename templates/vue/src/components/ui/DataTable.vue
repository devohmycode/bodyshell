<script setup lang="ts" generic="Row extends Record<string, unknown>">
// A table of rows and columns: a header row, columns aligned to the start, centre or end, an
// optional caption, and a line saying so when there are no rows. Any cell can show more than text.
// With a height limit, the rows scroll under a header that stays in sight. A sortable column sorts
// from its header (ascending, then descending), and a selectable table selects a row with the mouse
// or with the arrows, Home and End.
// After the catalogue of SIGMA-UI (MIT).
import { ArrowDown, ArrowUp, ChevronsUpDown } from '@lucide/vue'
import { computed, nextTick, ref } from 'vue'
import { useI18n } from 'vue-i18n'
export interface TableColumn {
  /** The field of a row shown in this column. */
  key: string
  label: string
  align?: 'start' | 'center' | 'end'
  /** Any CSS length. */
  width?: string
  /** Sorts from the column's header. */
  sortable?: boolean
  /** The field to sort by, when it is not the one shown (a size in bytes behind "4.2 MB"). */
  sortBy?: string
}

export interface TableSort {
  key: string
  direction: 'ascending' | 'descending'
}

const props = withDefaults(
  defineProps<{
    columns: TableColumn[]
    rows: Row[]
    /** The field that tells one row from another. */
    rowKey: keyof Row & string
    caption?: string
    emptyText?: string
    /** Any CSS length: past it, the rows scroll under the header. */
    maxHeight?: string
    /** Lets the mouse and the arrows select a row (`v-model:selected` holds its key). */
    selectable?: boolean
  }>(),
  {},
)

/** The column the rows are sorted by; none keeps the order of `rows`. */
const sort = defineModel<TableSort | null>('sort', { default: null })
/** The key of the selected row. */
const selected = defineModel<string | number | null>('selected', { default: null })

const { t, locale } = useI18n()
const emptyTextText = computed(() => props.emptyText ?? t('controls.table.empty'))

// A cell is drawn by the slot `cell-<key>` when there is one, as text otherwise.
defineSlots<{
  [name: string]: (props: { row: Row; value: unknown }) => unknown
}>()

const collator = computed(() => new Intl.Collator(locale.value, { numeric: true, sensitivity: 'base' }))

const isEmpty = (value: unknown) => value == null || value === ''

function compare(a: unknown, b: unknown) {
  if (typeof a === 'number' && typeof b === 'number') return a - b
  return collator.value.compare(String(a), String(b))
}

const shownRows = computed(() => {
  const current = sort.value
  const column = current && props.columns.find((item) => item.key === current.key)
  if (!current || !column) return props.rows
  const field = column.sortBy ?? column.key
  const sign = current.direction === 'ascending' ? 1 : -1
  return [...props.rows].sort((a, b) => {
    // Empty values go last, whatever the direction.
    const emptyA = isEmpty(a[field])
    const emptyB = isEmpty(b[field])
    if (emptyA || emptyB) return Number(emptyA) - Number(emptyB)
    return compare(a[field], b[field]) * sign
  })
})

function sortBy(column: TableColumn) {
  const ascending = sort.value?.key !== column.key || sort.value.direction === 'descending'
  sort.value = { key: column.key, direction: ascending ? 'ascending' : 'descending' }
}

function ariaSort(column: TableColumn) {
  return sort.value?.key === column.key ? sort.value.direction : undefined
}

// Selection: the selected row (or the first) is the one Tab stop of the rows.
const body = ref<HTMLElement | null>(null)

const keyOf = (row: Row) => row[props.rowKey]
const selectedIndex = computed(() => shownRows.value.findIndex((row) => keyOf(row) === selected.value))
const tabIndexRow = computed(() => Math.max(selectedIndex.value, 0))

async function select(index: number, focus: boolean) {
  const row = shownRows.value[index]
  if (!row) return
  selected.value = keyOf(row) as string | number
  if (!focus) return
  await nextTick()
  const element = body.value?.querySelectorAll<HTMLElement>('tr[data-row]')[index]
  element?.focus({ preventScroll: true })
  element?.scrollIntoView({ block: 'nearest' })
}

function onKeydown(event: KeyboardEvent, index: number) {
  const last = shownRows.value.length - 1
  const page = Math.max(1, Math.floor((body.value?.parentElement?.parentElement?.clientHeight ?? 0) / 40) - 1)
  const targets: Record<string, number> = {
    ArrowDown: Math.min(index + 1, last),
    ArrowUp: Math.max(index - 1, 0),
    Home: 0,
    End: last,
    PageDown: Math.min(index + page, last),
    PageUp: Math.max(index - page, 0),
  }
  const target = targets[event.key]
  // Keys typed in a control inside a cell stay with that control.
  if (event.target !== event.currentTarget) return
  if (target === undefined || event.altKey || event.ctrlKey || event.metaKey) return
  event.preventDefault()
  select(target, true)
}
</script>

<template>
  <div class="table-wrap" :class="{ 'table-wrap--limited': maxHeight }" :style="{ maxHeight }">
    <table class="table" :role="selectable ? 'grid' : undefined" :aria-readonly="selectable ? true : undefined">
      <caption v-if="caption" class="table__caption">
        {{ caption }}
      </caption>
      <thead>
        <tr>
          <th
            v-for="column in columns"
            :key="column.key"
            scope="col"
            :aria-sort="ariaSort(column)"
            :style="{ width: column.width, textAlign: column.align }"
          >
            <button
              v-if="column.sortable"
              class="table__sort"
              :class="{ 'table__sort--active': sort?.key === column.key }"
              type="button"
              @click="sortBy(column)"
            >
              {{ column.label }}
              <ArrowUp
                v-if="sort?.key === column.key && sort.direction === 'ascending'"
                :size="13"
                aria-hidden="true"
              />
              <ArrowDown v-else-if="sort?.key === column.key" :size="13" aria-hidden="true" />
              <ChevronsUpDown v-else :size="13" aria-hidden="true" />
            </button>
            <template v-else>{{ column.label }}</template>
          </th>
        </tr>
      </thead>
      <tbody ref="body">
        <tr
          v-for="(row, index) in shownRows"
          :key="String(keyOf(row))"
          data-row
          :class="{ 'table__row--selected': selectable && index === selectedIndex }"
          :tabindex="selectable ? (index === tabIndexRow ? 0 : -1) : undefined"
          :aria-selected="selectable ? index === selectedIndex : undefined"
          @click="selectable && select(index, false)"
          @keydown="selectable && onKeydown($event, index)"
        >
          <td v-for="column in columns" :key="column.key" :style="{ textAlign: column.align }">
            <slot :name="`cell-${column.key}`" :row="row" :value="row[column.key]">
              {{ row[column.key] }}
            </slot>
          </td>
        </tr>
        <tr v-if="rows.length === 0">
          <td class="table__empty" :colspan="columns.length">{{ emptyTextText }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.table-wrap {
  overflow: auto;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius);
  background: hsl(var(--panel));
}

/* A row reached with the arrows is scrolled into view below the header, not under it. */
.table-wrap--limited {
  scroll-padding-top: 40px;
}

.table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  font-size: 0.88rem;
}

.table__caption {
  padding: 10px 12px;
  caption-side: bottom;
  color: hsl(var(--muted));
  font-size: 0.8rem;
  text-align: start;
}

th,
td {
  padding: 9px 12px;
  text-align: start;
  vertical-align: middle;
}

/* The header stays at the top while the rows scroll; its background must be opaque. */
th {
  position: sticky;
  z-index: 1;
  top: 0;
  background-color: hsl(var(--panel));
  background-image: linear-gradient(hsl(var(--fg) / 4%), hsl(var(--fg) / 4%));
  box-shadow: inset 0 -1px 0 hsl(var(--line));
  color: hsl(var(--muted));
  font-size: 0.8rem;
  font-weight: 600;
  white-space: nowrap;
}

.table__sort {
  display: inline-flex;
  align-items: center;
  margin: -3px -6px;
  padding: 3px 6px;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: inherit;
  font: inherit;
  gap: 6px;
}

.table__sort svg {
  flex: 0 0 auto;
  opacity: 0.55;
}

.table__sort:hover {
  background: hsl(var(--fg) / 8%);
  color: hsl(var(--fg));
}

.table__sort--active {
  color: hsl(var(--fg));
}

.table__sort--active svg {
  opacity: 1;
}

.table__sort:focus-visible {
  outline-offset: 0;
}

tbody tr + tr td {
  border-top: 1px solid hsl(var(--line));
}

tbody tr:hover td {
  background: hsl(var(--fg) / 4%);
}

tbody tr[tabindex] {
  cursor: default;
}

tbody tr[tabindex]:focus-visible {
  outline: 2px solid hsl(var(--accent) / 70%);
  outline-offset: -2px;
}

.table__row--selected td,
.table__row--selected:hover td {
  background: hsl(var(--accent) / 20%);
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
