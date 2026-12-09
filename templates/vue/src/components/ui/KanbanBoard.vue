<script setup lang="ts">
// A board of columns whose cards the user moves, within a column and from one to another, by
// dragging a handle or from the keyboard. Space lifts a card, the arrows move it (left and right
// change its column), Space drops it and Escape puts it back where it was. Each step is said aloud
// for screen readers. `v-model:columns` holds the columns; the `card` slot draws a card.
import { GripVertical } from '@lucide/vue'
import { VisuallyHidden } from 'reka-ui'
import { ref, useId } from 'vue'
import { useI18n } from 'vue-i18n'
import { type SortableItem, useSortable } from './shared/use-sortable'
import './shared/sortable.css'

export interface KanbanColumn {
  id: string
  title: string
  /** Its cards: each has an id and a label, which names its handle and what is said of its moves. */
  items: SortableItem[]
}

/** The columns, with their cards in their places. */
const columns = defineModel<KanbanColumn[]>('columns', { required: true })

const { t } = useI18n()
const root = ref<HTMLElement | null>(null)
const instructions = useId()

const cards = () => columns.value.flatMap((column) => column.items)

const sortable = useSortable({
  root,
  columns: () => columns.value.map((column) => ({ id: column.id, items: column.items.map((card) => card.id) })),
  nameOf: (id) => cards().find((card) => card.id === id)?.label ?? id,
  columnName: (id) => columns.value.find((column) => column.id === id)?.title ?? id,
  onChange: (next) => {
    const byId = new Map(cards().map((card) => [card.id, card]))
    columns.value = columns.value.map((column) => ({
      ...column,
      items: (next.find((entry) => entry.id === column.id)?.items ?? []).flatMap((id) => byId.get(id) ?? []),
    }))
  },
  texts: {
    lifted: (name, position, total) => t('controls.sortable.lifted', { name, position, total }),
    moved: (name, position, total, column) =>
      column === undefined
        ? t('controls.sortable.moved', { name, position, total })
        : t('controls.sortable.movedIn', { name, position, total, column }),
    dropped: (name, position, total, column) =>
      column === undefined
        ? t('controls.sortable.dropped', { name, position, total })
        : t('controls.sortable.droppedIn', { name, position, total, column }),
    canceled: (name) => t('controls.sortable.canceled', { name }),
  },
})
const { lifted, message } = sortable
</script>

<template>
  <div ref="root" class="kanban">
    <section
      v-for="column in columns"
      :key="column.id"
      class="kanban__column"
      :aria-label="column.title"
      :data-sortable-column="column.id"
    >
      <h3 class="kanban__title">
        {{ column.title }}
        <span class="kanban__count">{{ column.items.length }}</span>
      </h3>
      <ul class="kanban__cards">
        <li
          v-for="card in column.items"
          :key="card.id"
          class="sort-row kanban__card"
          :class="{ 'sort-row--lifted': lifted === card.id }"
          :data-sortable-item="card.id"
        >
          <button
            type="button"
            class="sort-handle"
            :data-sortable-handle="card.id"
            :aria-label="t('controls.sortable.handle', { name: card.label })"
            :aria-describedby="instructions"
            :aria-pressed="lifted === card.id"
            @keydown="sortable.onKeyDown($event, card.id)"
            @pointerdown="sortable.onPointerDown($event, card.id)"
            @blur="sortable.onBlur(card.id)"
          >
            <GripVertical :size="16" aria-hidden="true" />
          </button>
          <div class="sort-row__content">
            <slot name="card" :card="card" :column="column">{{ card.label }}</slot>
          </div>
        </li>
      </ul>
    </section>
    <span :id="instructions" hidden>{{ t('controls.sortable.instructions') }}</span>
    <VisuallyHidden aria-live="assertive">{{ message }}</VisuallyHidden>
  </div>
</template>

<style scoped>
.kanban {
  display: flex;
  align-items: flex-start;
  padding-bottom: 4px;
  overflow-x: auto;
  gap: 12px;
}

.kanban__column {
  display: flex;
  flex: 0 0 240px;
  flex-direction: column;
  padding: 8px;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius);
  background: hsl(var(--fg) / 4%);
  gap: 8px;
}

.kanban__title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 0;
  padding: 0 4px;
  font-size: 0.88rem;
  font-weight: 500;
}

.kanban__count {
  color: hsl(var(--muted));
  font-size: 0.76rem;
  font-variant-numeric: tabular-nums;
  font-weight: 400;
}

.kanban__cards {
  display: grid;
  align-content: start;
  min-height: 48px;
  margin: 0;
  padding: 0;
  gap: 6px;
  list-style: none;
}

.kanban__card {
  align-items: flex-start;
}
</style>
