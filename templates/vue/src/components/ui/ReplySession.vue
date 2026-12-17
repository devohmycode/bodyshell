<script setup lang="ts">
// A simulated continuation from a saved tool result, with one queue for both replies.
import { computed, ref, shallowRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from './AppButton.vue'
import CheckpointMark from './CheckpointMark.vue'
import MessageBranches from './MessageBranches.vue'
import MessageQueue, { type QueuedMessage } from './MessageQueue.vue'
import ResponseStream from './ResponseStream.vue'
import { branchesOf, type ReplyCheckpoint, startHistory, updateHistory } from './shared/reply-history'

const props = defineProps<{
  /** Mount a fresh session for a different checkpoint. Each text fragment is one step. */
  checkpoint: ReplyCheckpoint
  /** One entry per message ID. The initial order determines the delivery order. */
  messages: readonly QueuedMessage[]
}>()

const { t } = useI18n()
const labels = computed(() => ({
  original: t('agents.replySession.original'),
  alternative: t('agents.replySession.alternative'),
  running: t('agents.replySession.running'),
  stopped: t('agents.replySession.stopped'),
  done: t('agents.replySession.done'),
}))
const history = shallowRef(startHistory(props.messages.map((item) => item.id)))
const index = ref(0)
const compare = ref(false)
const panel = ref<HTMLDivElement>()
const branches = computed(() => branchesOf(history.value))
const selected = computed(() => branches.value[index.value] ?? branches.value[0]!)
const byId = computed(() => new Map(props.messages.map((item) => [item.id, item])))
const pending = computed(() => history.value.pending.flatMap((id) => byId.value.get(id) ?? []))

function dispatch(action: Parameters<typeof updateHistory>[1]) {
  history.value = updateHistory(history.value, action)
}

watch(selected, ({ status, id: runId, cursor, branch }, _, cleanup) => {
  if (status !== 'running') return
  const length = props.checkpoint[branch].length
  const timer = window.setTimeout(() => dispatch({ type: 'next', runId, cursor, length }), 1100)
  cleanup(() => window.clearTimeout(timer))
})

function switchBranch(next: number) {
  dispatch({ type: 'stop', runId: selected.value.id })
  index.value = next
}

function restore() {
  dispatch({ type: 'restore' })
  index.value = 1
  panel.value?.focus({ preventScroll: true })
}
</script>

<template>
  <div data-slot="reply-session" class="session">
    <CheckpointMark
      :label="t('agents.replySession.saved')"
      :detail="checkpoint.callId"
      :restorable="branches.length === 1"
      @restore="restore"
    />
    <p :data-call-id="checkpoint.callId" class="session__note">{{ checkpoint.result }}</p>
    <div ref="panel" tabindex="-1" role="group" :aria-label="labels[selected.branch]" class="session__row">
      <strong>{{ labels[selected.branch] }}</strong>
      <MessageBranches :model-value="index" :count="branches.length" @update:model-value="switchBranch" />
      <AppButton v-if="branches.length > 1" size="sm" :aria-pressed="compare" @click="compare = !compare">{{
        t('agents.replySession.compare')
      }}</AppButton>
    </div>
    <div class="session__replies">
      <div
        v-for="run of compare ? branches : [selected]"
        :key="run.branch"
        :data-branch="run.branch"
        :data-run-id="run.id"
        :data-status="run.status"
        class="session__reply"
      >
        <strong v-if="compare">{{ labels[run.branch] }}</strong>
        <ResponseStream
          :text="checkpoint[run.branch].slice(0, run.cursor).join(' ')"
          :status="run.status === 'running' ? 'streaming' : 'complete'"
        />
        <p
          v-for="{ id } in history.sent.filter((item) => item.branch === run.branch)"
          :key="id"
          :data-message-id="id"
          class="session__sent"
        >
          <span class="session__note">{{ t('agents.replySession.sent') }}</span> {{ byId.get(id)?.text }}
        </p>
      </div>
    </div>
    <div class="session__row">
      <AppButton
        variant="primary"
        size="sm"
        :disabled="selected.status !== 'stopped'"
        @click="dispatch({ type: 'resume', runId: selected.id })"
        >{{ t('agents.replySession.resume') }}</AppButton
      >
      <AppButton
        size="sm"
        :disabled="selected.status !== 'running'"
        @click="dispatch({ type: 'stop', runId: selected.id })"
        >{{ t('agents.replySession.stop') }}</AppButton
      >
      <span role="status" class="session__note">{{ labels[selected.status] }}</span>
    </div>
    <MessageQueue
      :items="pending"
      sendable
      @send-now="dispatch({ type: 'send', id: $event, branch: selected.branch })"
      @remove="dispatch({ type: 'remove', id: $event, branch: selected.branch })"
    />
  </div>
</template>

<style scoped>
.session {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;
  gap: 12px;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius);
  padding: 16px;
  font-size: 0.88rem;
}
.session__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.session__note {
  color: hsl(var(--muted));
  font-size: 0.8rem;
}
.session__replies {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
  gap: 12px;
}
.session__reply {
  display: grid;
  align-content: start;
  gap: 5px;
  border-radius: var(--radius);
  background: hsl(var(--panel));
  padding: 12px;
}
.session__sent {
  border-top: 1px solid hsl(var(--line));
  padding-top: 8px;
  overflow-wrap: anywhere;
}
</style>
