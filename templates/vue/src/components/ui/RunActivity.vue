<script setup lang="ts">
// One activity log per run. Use the conversation, branch and run IDs as the key.
// Calls keep their own IDs, even when two tasks use the same tool at once.
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AgentActivity, { type ActivityItem } from './AgentActivity.vue'
import AppButton from './AppButton.vue'
import ToolCall, { type ToolCallStatus } from './ToolCall.vue'

export interface RunCall {
  id: string
  name: string
  target: string
  status: ToolCallStatus
  /** Formatted in the reader's locale. */
  duration?: string
  result?: string
  error?: string
}

export interface RunTask {
  id: string
  title: string
  kind: ActivityItem['kind']
  parallel?: boolean
  calls: readonly RunCall[]
}

const props = defineProps<{
  /** A short, distinct run name. */
  title: string
  /** Elapsed time, not the sum of overlapping calls. */
  duration?: string
  status: 'working' | 'complete'
  tasks: readonly RunTask[]
}>()

defineEmits<{
  /** Restore focus to the message that started this run. */
  return: []
}>()

const { t } = useI18n()
const errorsOnly = ref(false)
const visible = computed(() => {
  const rows = new Map<string, RunTask>()
  for (const task of props.tasks) {
    const calls = errorsOnly.value ? task.calls.filter((call) => call.status === 'error') : task.calls
    if (!errorsOnly.value || calls.length) rows.set(task.id, { ...task, calls })
  }
  return rows
})
const items = computed<ActivityItem[]>(() =>
  Array.from(visible.value.values(), (task) => ({ id: task.id, kind: task.kind, text: task.title })),
)
</script>

<template>
  <AgentActivity
    role="group"
    :aria-label="title"
    :items="items"
    :status="status"
    :collapse-on-complete="false"
    max-height="360px"
  >
    <template #title>{{ duration ? `${title} · ${duration}` : title }}</template>
    <template #toolbar>
      <div class="run-actions">
        <AppButton
          size="sm"
          :variant="errorsOnly ? 'primary' : 'outline'"
          :aria-pressed="errorsOnly"
          @click="errorsOnly = !errorsOnly"
        >
          {{ t('agents.runActivity.errorsOnly') }}
        </AppButton>
        <AppButton size="sm" variant="ghost" @click="$emit('return')">
          {{ t('agents.runActivity.back') }}
        </AppButton>
        <span role="status">{{ errorsOnly && !items.length ? t('agents.runActivity.noErrors') : '' }}</span>
      </div>
    </template>
    <template #detail="{ item }">
      <div class="run-calls">
        <span v-if="visible.get(item.id)?.parallel">{{ t('agents.runActivity.parallel') }}</span>
        <ToolCall
          v-for="call in visible.get(item.id)?.calls"
          :key="call.id"
          :name="call.name"
          :summary="call.target"
          :status="call.status"
          :duration="call.duration"
          :input="call.target"
          :output="call.result"
          :error="call.error"
        />
      </div>
    </template>
  </AgentActivity>
</template>

<style scoped>
.run-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  margin-top: 8px;
  gap: 8px;
}

.run-calls {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 6px;
}

.run-calls > span,
.run-actions > span {
  color: hsl(var(--muted));
  font-size: 0.8rem;
}
</style>
