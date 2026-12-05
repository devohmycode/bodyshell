<script setup lang="ts">
// A list whose items the user puts in order, by dragging a handle or from the keyboard: Space lifts
// an item, the arrows move it, Space drops it and Escape puts it back where it was. Each step is said
// aloud for screen readers. `v-model:items` holds the items; the `item` slot draws one beside its
// handle.
import { GripVertical } from '@lucide/vue'
import { VisuallyHidden } from 'reka-ui'
import { ref, useId } from 'vue'
import { useI18n } from 'vue-i18n'
import { type SortableItem, useSortable } from './shared/use-sortable'
import './shared/sortable.css'

defineProps<{
  /** Names the list. */
  label: string
}>()

/** The items, in their order: each has an id and a label, which names its handle and what is said of its moves. */
const items = defineModel<SortableItem[]>('items', { required: true })

const { t } = useI18n()
const root = ref<HTMLElement | null>(null)
const instructions = useId()

const sortable = useSortable({
  root,
  columns: () => [{ id: 'list', items: items.value.map((item) => item.id) }],
  nameOf: (id) => items.value.find((item) => item.id === id)?.label ?? id,
  onChange: (next) => {
    const order = next[0]?.items ?? []
    const byId = new Map(items.value.map((item) => [item.id, item]))
    items.value = order.flatMap((id) => byId.get(id) ?? [])
  },
  texts: {
    lifted: (name, position, total) => t('controls.sortable.lifted', { name, position, total }),
    moved: (name, position, total) => t('controls.sortable.moved', { name, position, total }),
    dropped: (name, position, total) => t('controls.sortable.dropped', { name, position, total }),
    canceled: (name) => t('controls.sortable.canceled', { name }),
  },
})
const { lifted, message } = sortable
</script>

<template>
  <div ref="root" class="sortable">
    <ul class="sortable__list" :aria-label="label" data-sortable-column="list">
      <li
        v-for="item in items"
        :key="item.id"
        class="sort-row"
        :class="{ 'sort-row--lifted': lifted === item.id }"
        :data-sortable-item="item.id"
      >
        <button
          type="button"
          class="sort-handle"
          :data-sortable-handle="item.id"
          :aria-label="t('controls.sortable.handle', { name: item.label })"
          :aria-describedby="instructions"
          :aria-pressed="lifted === item.id"
          @keydown="sortable.onKeyDown($event, item.id)"
          @pointerdown="sortable.onPointerDown($event, item.id)"
          @blur="sortable.onBlur(item.id)"
        >
          <GripVertical :size="16" aria-hidden="true" />
        </button>
        <div class="sort-row__content">
          <slot name="item" :item="item">{{ item.label }}</slot>
        </div>
      </li>
    </ul>
    <span :id="instructions" hidden>{{ t('controls.sortable.instructions') }}</span>
    <VisuallyHidden aria-live="assertive">{{ message }}</VisuallyHidden>
  </div>
</template>

<style scoped>
.sortable__list {
  display: grid;
  margin: 0;
  padding: 0;
  gap: 6px;
  list-style: none;
}
</style>
