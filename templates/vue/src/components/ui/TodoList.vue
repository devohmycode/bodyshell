<script setup lang="ts">
// An agent's plan as a list of tasks: waiting, under way, done or dropped. The header counts the
// tasks done and fills a bar, and the list folds once they all are (with `collapseOnComplete`).
// After the Todo List of beUI (MIT).
import { Check, ChevronDown, Circle, LoaderCircle, X } from '@lucide/vue'
import { CollapsibleContent, CollapsibleRoot, CollapsibleTrigger } from 'reka-ui'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import './shared/agent.css'

export type TodoStatus = 'pending' | 'in-progress' | 'completed' | 'cancelled'

export interface TodoItem {
  id: string
  text: string
  status: TodoStatus
}

const props = withDefaults(
  defineProps<{
    title?: string
    items: TodoItem[]
    /** Folds the list once every task is done. */
    collapseOnComplete?: boolean
    /** Any CSS length from which the list scrolls. */
    maxHeight?: string
  }>(),
  {
    maxHeight: '248px',
  },
)

const { t } = useI18n()
const titleText = computed(() => props.title ?? t('agents.todo.title'))

const live = computed(() => props.items.filter((item) => item.status !== 'cancelled'))
const completed = computed(() => live.value.filter((item) => item.status === 'completed').length)
const allDone = computed(() => live.value.length > 0 && completed.value === live.value.length)
const open = ref(true)

watch(allDone, (done) => {
  if (done && props.collapseOnComplete) open.value = false
})
</script>

<template>
  <CollapsibleRoot v-model:open="open" class="todo">
    <CollapsibleTrigger class="todo__trigger">
      <span class="todo__title">{{ titleText }}</span>
      <span class="todo__count">{{ t('agents.todo.count', { done: completed, total: live.length }) }}</span>
      <span class="todo__track" aria-hidden="true">
        <span class="todo__fill" :style="{ width: `${live.length ? (completed / live.length) * 100 : 0}%` }" />
      </span>
      <ChevronDown class="fold-chevron" :size="14" aria-hidden="true" />
    </CollapsibleTrigger>
    <CollapsibleContent class="fold">
      <ul class="todo__list" :style="{ maxHeight }">
        <li v-for="item in items" :key="item.id" class="todo__item" :data-status="item.status">
          <span class="todo__sign">
            <Check v-if="item.status === 'completed'" :size="11" :stroke-width="3.5" aria-hidden="true" />
            <LoaderCircle v-else-if="item.status === 'in-progress'" class="todo__spin" :size="13" aria-hidden="true" />
            <X v-else-if="item.status === 'cancelled'" :size="11" :stroke-width="3" aria-hidden="true" />
            <Circle v-else :size="13" aria-hidden="true" />
          </span>
          <span class="todo__text">{{ item.text }}</span>
          <span class="visually-hidden">({{ t(`agents.todo.states.${item.status}`) }})</span>
        </li>
      </ul>
    </CollapsibleContent>
  </CollapsibleRoot>
</template>

<style scoped>
.todo {
  overflow: hidden;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius-lg);
  background: hsl(var(--panel) / var(--panel-alpha));
  font-size: 0.88rem;
}

.todo__trigger {
  display: flex;
  width: 100%;
  align-items: center;
  padding: 9px 12px;
  border: 0;
  background: transparent;
  gap: 10px;
  text-align: start;
}

.todo__trigger:focus-visible {
  outline-offset: -2px;
}

.todo__title {
  font-weight: 600;
}

.todo__count {
  color: hsl(var(--muted));
  font-size: 0.78rem;
  font-variant-numeric: tabular-nums;
}

.todo__track {
  overflow: hidden;
  height: 4px;
  flex: 1;
  border-radius: 999px;
  background: hsl(var(--fg) / 12%);
}

.todo__fill {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: hsl(var(--accent));
  transition: width 0.3s ease-out;
}

.todo__trigger .fold-chevron {
  color: hsl(var(--muted));
}

.todo__list {
  display: grid;
  overflow: auto;
  padding: 4px 12px 10px;
  margin: 0;
  gap: 2px;
  list-style: none;
}

.todo__item {
  display: grid;
  align-items: start;
  padding: 3px 0;
  gap: 9px;
  grid-template-columns: 17px minmax(0, 1fr);
}

.todo__sign {
  display: flex;
  width: 17px;
  height: 17px;
  align-items: center;
  justify-content: center;
  margin-top: 2px;
  border-radius: 50%;
  color: hsl(var(--muted));
}

.todo__item[data-status='completed'] .todo__sign {
  background: hsl(var(--success));
  color: hsl(var(--panel));
}

.todo__item[data-status='in-progress'] .todo__sign {
  color: hsl(var(--accent));
}

.todo__spin {
  animation: agent-spin 1s linear infinite;
}

.todo__text {
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.todo__item[data-status='completed'] .todo__text,
.todo__item[data-status='cancelled'] .todo__text {
  color: hsl(var(--muted));
}

.todo__item[data-status='cancelled'] .todo__text {
  text-decoration: line-through;
}

.todo__item[data-status='in-progress'] .todo__text {
  font-weight: 500;
}

@media (prefers-reduced-motion: reduce) {
  .todo__fill {
    transition: none;
  }

  .todo__spin {
    animation: none;
  }
}
</style>
