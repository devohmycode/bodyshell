<script setup lang="ts">
// What an agent did on the way to its answer, as one quiet log: thoughts, searches, files read,
// tools called, edits. It stays open while the work goes on, then folds to one line that gives the
// time it took.
// After the Agent Activity of beUI (MIT).
import { Brain, ChevronDown, FileText, Pencil, Search, Wrench } from '@lucide/vue'
import { CollapsibleContent, CollapsibleRoot, CollapsibleTrigger } from 'reka-ui'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import './shared/agent.css'

export interface ActivityItem {
  id: string
  /** What kind of step it is; it picks the sign. */
  kind: 'thought' | 'search' | 'read' | 'tool' | 'edit'
  text: string
  /** The quiet rest of the line: a file, a count. */
  detail?: string
}

const props = withDefaults(
  defineProps<{
    items: ActivityItem[]
    status?: 'working' | 'complete'
    /** The seconds the work took, once it is over. */
    duration?: number
    /** Folds the log when the work ends. */
    collapseOnComplete?: boolean
    /** Any CSS length from which the log scrolls. */
    maxHeight?: string
  }>(),
  {
    status: 'working',
    collapseOnComplete: true,
    maxHeight: '208px',
  },
)

const { t } = useI18n()

const ICONS = { thought: Brain, search: Search, read: FileText, tool: Wrench, edit: Pencil } as const

const open = ref(props.status === 'working')

watch(
  () => props.status,
  (status) => {
    if (status === 'working') open.value = true
    else if (props.collapseOnComplete) open.value = false
  },
)

const title = computed(() => {
  if (props.status === 'working') return t('agents.thought.working')
  return props.duration === undefined
    ? t('agents.thought.done')
    : t('agents.thought.doneFor', { duration: `${props.duration} s` })
})
</script>

<template>
  <CollapsibleRoot v-model:open="open" class="activity" :data-status="status">
    <CollapsibleTrigger class="activity__trigger">
      <Brain :size="14" aria-hidden="true" />
      <span :class="{ shimmer: status === 'working' }"><slot name="title">{{ title }}</slot></span>
      <ChevronDown class="fold-chevron" :size="14" aria-hidden="true" />
    </CollapsibleTrigger>
    <CollapsibleContent class="fold">
      <slot name="toolbar" />
      <ol class="activity__list" :style="{ maxHeight }" tabindex="0">
        <li v-for="item in items" :key="item.id" class="activity__item" :data-kind="item.kind">
          <span class="activity__sign"><component :is="ICONS[item.kind]" :size="12" aria-hidden="true" /></span>
          <span class="activity__text">
            {{ item.text }}
            <span v-if="item.detail" class="activity__detail">{{ item.detail }}</span>
          </span>
          <slot name="detail" :item="item" />
        </li>
      </ol>
    </CollapsibleContent>
  </CollapsibleRoot>
</template>

<style scoped>
.activity {
  display: grid;
  font-size: 0.86rem;
  grid-template-columns: minmax(0, 1fr);
}

.activity__trigger {
  display: flex;
  width: fit-content;
  max-width: 100%;
  align-items: center;
  padding: 2px 0;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: hsl(var(--muted));
  gap: 6px;
}

.activity__trigger:hover {
  color: hsl(var(--fg));
}

.activity__list {
  display: grid;
  overflow: auto;
  padding: 0;
  margin: 6px 0 0;
  gap: 0;
  list-style: none;
}

.activity__list:focus-visible {
  outline: 2px solid hsl(var(--accent) / 70%);
  outline-offset: 2px;
}

/* Each row draws its own stretch of the rail, so that the list can scroll. */
.activity__item {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: start;
  padding: 3px 0 3px 26px;
  animation: agent-rise 0.24s cubic-bezier(0.16, 1, 0.3, 1) both;
}

.activity__item::before {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 8px;
  width: 1px;
  background: hsl(var(--line));
  content: '';
}

.activity__item:first-child::before {
  top: 10px;
}

.activity__item:last-child::before {
  bottom: calc(100% - 10px);
}

.activity__sign {
  position: absolute;
  top: 4px;
  left: 0;
  display: flex;
  width: 17px;
  height: 17px;
  align-items: center;
  justify-content: center;
  border: 1px solid hsl(var(--line));
  border-radius: 50%;
  background: hsl(var(--panel));
  color: hsl(var(--muted));
}

.activity__text {
  min-width: 0;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.activity__detail {
  color: hsl(var(--muted));
  font-family: var(--font-mono);
  font-size: 0.78rem;
}

@media (prefers-reduced-motion: reduce) {
  .activity__item {
    animation: none;
  }
}
</style>
