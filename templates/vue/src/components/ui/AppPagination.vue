<script setup lang="ts">
// Page buttons for a long list: previous and next, the first and last page, the numbers around the
// current one, and dots for the gaps.
// After the catalogue of SIGMA-UI (MIT).
import { ChevronLeft, ChevronRight, Ellipsis } from '@lucide/vue'
import {
  PaginationEllipsis,
  PaginationList,
  PaginationListItem,
  PaginationNext,
  PaginationPrev,
  PaginationRoot,
} from 'reka-ui'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const props = withDefaults(
  defineProps<{
    /** How many entries there are in all. */
    total: number
    pageSize?: number
    /** How many pages show on each side of the current one. */
    siblingCount?: number
    label?: string
  }>(),
  {
    pageSize: 10,
    siblingCount: 1,
  },
)

const { t } = useI18n()
const labelText = computed(() => props.label ?? t('controls.pagination.label'))

/** The page on screen, counted from 1. */
const page = defineModel<number>('page', { required: true })
</script>

<template>
  <PaginationRoot
    v-model:page="page"
    class="pagination"
    :total="total"
    :items-per-page="pageSize"
    :sibling-count="siblingCount"
    show-edges
    :aria-label="labelText"
  >
    <PaginationList v-slot="{ items }" class="pagination__list">
      <PaginationPrev class="pagination__button" :aria-label="t('controls.pagination.previous')">
        <ChevronLeft :size="15" />
      </PaginationPrev>
      <template v-for="(item, index) in items" :key="index">
        <PaginationListItem
          v-if="item.type === 'page'"
          class="pagination__button"
          :value="item.value"
          :aria-label="`Page ${item.value}`"
        >
          {{ item.value }}
        </PaginationListItem>
        <PaginationEllipsis v-else class="pagination__ellipsis" :index="index">
          <Ellipsis :size="15" />
        </PaginationEllipsis>
      </template>
      <PaginationNext class="pagination__button" :aria-label="t('controls.pagination.next')">
        <ChevronRight :size="15" />
      </PaginationNext>
    </PaginationList>
  </PaginationRoot>
</template>

<style scoped>
.pagination__list {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
}

.pagination__button,
.pagination__ellipsis {
  display: inline-flex;
  min-width: 32px;
  height: 32px;
  align-items: center;
  justify-content: center;
  padding: 0 8px;
  border-radius: var(--radius);
  font-size: 0.86rem;
  font-variant-numeric: tabular-nums;
}

.pagination__button {
  border: 1px solid transparent;
  background: transparent;
  color: hsl(var(--fg));
  transition:
    background 0.15s ease-out,
    border-color 0.15s ease-out;
}

.pagination__button:hover:not(:disabled) {
  background: hsl(var(--fg) / 8%);
}

.pagination__button[data-selected] {
  border-color: hsl(var(--accent));
  background: hsl(var(--accent));
  color: hsl(var(--accent-fg));
}

.pagination__ellipsis {
  color: hsl(var(--muted));
}
</style>
