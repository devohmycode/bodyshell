<script setup lang="ts">
// A list of items to pick from, one at a time or several (with `multiple`): each item has a label,
// and an icon and a line under it if wished, and the selection is drawn in the accent colour. The
// arrows, Home and End and the first letters of a label move through it, Space selects, and Enter
// or a double click opens an item. Past `maxHeight`, the list scrolls. Empty, it says so, as a
// paragraph: a list box with no option would puzzle a screen reader.
import { Check } from '@lucide/vue'
import { ListboxContent, ListboxItem, ListboxItemIndicator, ListboxRoot } from 'reka-ui'
import { computed, onBeforeUnmount, onMounted, onUpdated, useTemplateRef, type Component } from 'vue'
import { listMotion } from './shared/list-motion'
import { useI18n } from 'vue-i18n'

export interface ListItem {
  value: string
  label: string
  description?: string
  icon?: Component
  disabled?: boolean
}

const props = defineProps<{
  items: ListItem[]
  /** The list's name for assistive technology. */
  label: string
  multiple?: boolean
  disabled?: boolean
  /** Any CSS length: the list scrolls past it. */
  maxHeight?: string
  emptyText?: string
}>()

/** The value of the selected item, or the values of the selected items with `multiple`. */
const model = defineModel<string | string[]>()

const emit = defineEmits<{
  /** Enter or a double click on an item. */
  open: [item: ListItem]
}>()

// An item is drawn by the slot `item` when there is one, as its icon, label and line otherwise.
defineSlots<{
  item?: (props: { item: ListItem; selected: boolean }) => unknown
}>()

const { t } = useI18n()
const list = useTemplateRef<InstanceType<typeof ListboxContent>>('list')
const motion = listMotion()
function updateRows() {
  motion.update(list.value?.$el ?? null)
}
onMounted(updateRows)
onUpdated(updateRows)
onBeforeUnmount(motion.dispose)
const emptyTextText = computed(() => props.emptyText ?? t('controls.list.empty'))

// Opening an item makes it the selection of a single list; a list of several keeps its selection.
function open(item: ListItem) {
  if (props.disabled || item.disabled) return
  if (!props.multiple) model.value = item.value
  emit('open', item)
}
</script>

<template>
  <p v-if="items.length === 0" class="list list__empty" :data-disabled="disabled ? '' : undefined">
    {{ emptyTextText }}
  </p>
  <ListboxRoot
    v-else
    v-model="model"
    class="list"
    :multiple="multiple"
    :disabled="disabled"
    :selection-behavior="multiple ? 'toggle' : 'replace'"
    :data-disabled="disabled ? '' : undefined"
  >
    <ListboxContent ref="list" class="list__content" :aria-label="label" :style="{ maxHeight }">
      <ListboxItem
        v-for="item in items"
        :key="item.value"
        v-slot="{ selected }"
        class="list__item"
        :data-list-key="item.value"
        :value="item.value"
        :disabled="item.disabled"
        @keydown.enter.exact.stop.prevent="open(item)"
        @dblclick="open(item)"
      >
        <slot name="item" :item="item" :selected="selected">
          <component :is="item.icon" v-if="item.icon" class="list__icon" :size="16" aria-hidden="true" />
          <span class="list__text">
            <span class="list__label">{{ item.label }}</span>
            <span v-if="item.description" class="list__description">{{ item.description }}</span>
          </span>
        </slot>
        <ListboxItemIndicator class="list__check">
          <Check :size="15" aria-hidden="true" />
        </ListboxItemIndicator>
      </ListboxItem>
    </ListboxContent>
  </ListboxRoot>
</template>

<style scoped>
.list {
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius);
  background: hsl(var(--input));
}

.list[data-disabled] {
  opacity: 0.45;
}

.list__content {
  overflow-anchor: none;
  display: flex;
  flex-direction: column;
  padding: 4px;
  overflow: auto;
  gap: 2px;
  outline: none;
}

.list__content:focus-visible {
  border-radius: var(--radius);
  outline: 2px solid hsl(var(--accent) / 70%);
  outline-offset: 2px;
}

.list__item {
  display: flex;
  align-items: center;
  padding: 7px 10px;
  border-radius: var(--radius-sm);
  color: hsl(var(--fg));
  cursor: pointer;
  font-size: 0.88rem;
  gap: 10px;
  outline: none;
  user-select: none;
}

.list__item:hover:not([data-disabled]),
.list__item[data-highlighted] {
  background: hsl(var(--fg) / 8%);
}

.list__item:focus-visible {
  outline: 2px solid hsl(var(--accent) / 70%);
  outline-offset: -2px;
}

.list__item[data-state='checked'] {
  background: hsl(var(--accent));
  color: hsl(var(--accent-fg));
}

.list__item[data-disabled] {
  cursor: default;
  opacity: 0.45;
}

.list__icon {
  flex: 0 0 auto;
  color: hsl(var(--icon));
}

.list__item[data-state='checked'] .list__icon {
  color: inherit;
}

.list__text {
  display: flex;
  min-width: 0;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 1px;
}

.list__label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.list__description {
  color: hsl(var(--muted));
  font-size: 0.8rem;
}

.list__item[data-state='checked'] .list__description {
  color: inherit;
  opacity: 0.85;
}

.list__check {
  display: inline-flex;
  flex: 0 0 auto;
  margin-inline-start: auto;
}

.list__empty {
  margin: 0;
  padding: 14px 10px;
  color: hsl(var(--muted));
  font-size: 0.86rem;
  text-align: center;
}
</style>
