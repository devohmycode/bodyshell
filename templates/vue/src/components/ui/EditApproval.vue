<script setup lang="ts">
// Review one proposed edit, decide once, then show only the matching tool result.
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from './AppButton.vue'
import FileDiff, { type DiffLine } from './FileDiff.vue'
import ToolApproval, { type ApprovalRisk } from './ToolApproval.vue'
import ToolCall from './ToolCall.vue'

export interface EditFile {
  file: string
  lines: DiffLine[]
}

export interface EditRequest {
  conversationId: string
  branchId: string
  runId: string
  callId: string
  tool: string
  scope: string
  proposed: EditFile[]
}

export type EditChoice = 'approved' | 'denied' | 'cancelled'

export interface EditResult {
  request: EditRequest
  applied: EditFile[]
  error?: string
}

// A changed scope or even a changed line requires a fresh decision.
function identity(request: EditRequest) {
  const { conversationId, branchId, runId, callId, tool, scope, proposed } = request
  return JSON.stringify([
    conversationId,
    branchId,
    runId,
    callId,
    tool,
    scope,
    proposed.map(({ file, lines }) => [
      file,
      lines.map(({ type, oldLine, newLine, content }) => [type, oldLine, newLine, content]),
    ]),
  ])
}

const props = defineProps<{
  /** Supply a new call ID for every retry. Keep each request immutable. */
  request: EditRequest
  title: string
  risk: ApprovalRisk
  expired?: boolean
  /** Report what actually changed, including an empty list if no file changed. */
  result?: EditResult
}>()
const emit = defineEmits<{ decision: [request: EditRequest, choice: EditChoice] }>()
const { t } = useI18n()
const summary = ref<HTMLParagraphElement>()
const key = computed(() => identity(props.request))
const status = ref<EditChoice | 'pending' | 'expired'>('pending')
watch(
  [key, () => props.expired],
  ([id, expired], [previous]) => {
    if (id !== previous) status.value = 'pending'
    if (expired && status.value === 'pending') status.value = 'expired'
  },
  { immediate: true },
)
const receipt = computed(() =>
  status.value === 'approved' && props.result && identity(props.result.request) === key.value
    ? props.result
    : undefined,
)
const verdict = computed(() => {
  switch (status.value) {
    case 'approved':
      return t('agents.approval.allowed')
    case 'denied':
      return t('agents.approval.denied')
    case 'cancelled':
      return t('agents.editApproval.cancelled')
    case 'expired':
      return t('agents.editApproval.expired')
    default:
      return ''
  }
})

function decide(choice: EditChoice) {
  if (props.expired || status.value !== 'pending') return
  status.value = choice
  summary.value?.focus({ preventScroll: true })
  emit('decision', props.request, choice)
}
</script>

<template>
  <div
    data-slot="edit-approval"
    :data-status="status"
    :data-call-id="request.callId"
    role="group"
    :aria-label="title"
    class="edit-review"
  >
    <p ref="summary" tabindex="-1" class="edit-review__summary">
      <code>{{ request.tool }} · {{ request.callId }}</code>
      <span>{{ t('agents.editApproval.scope') }} <code>{{ request.scope }}</code></span>
      <strong role="status">{{ verdict }}</strong>
    </p>
    <div role="group" :aria-label="t('agents.editApproval.proposed')" class="edit-review__changes">
      <h4>{{ t('agents.editApproval.proposed') }}</h4>
      <FileDiff v-for="change in request.proposed" :key="change.file" :file="change.file" :lines="change.lines" />
    </div>
    <template v-if="status === 'pending'">
      <ToolApproval
        :tool="request.tool"
        :title="title"
        :risk="risk"
        @approve="decide('approved')"
        @deny="decide('denied')"
      />
      <AppButton variant="ghost" size="sm" class="edit-review__cancel" @click="decide('cancelled')">{{
        t('agents.editApproval.cancel')
      }}</AppButton>
    </template>
    <ToolCall
      v-if="status === 'approved'"
      :key="key"
      :name="request.tool"
      :summary="request.callId"
      :status="receipt ? (receipt.error ? 'error' : 'success') : 'running'"
      :error="receipt?.error"
      :open="true"
    >
      <div v-if="receipt" role="group" :aria-label="t('agents.editApproval.applied')" class="edit-review__changes">
        <h4>{{ t('agents.editApproval.applied') }}</h4>
        <FileDiff v-for="change in receipt.applied" :key="change.file" :file="change.file" :lines="change.lines" />
        <p v-if="!receipt.applied.length">{{ t('agents.editApproval.noChanges') }}</p>
      </div>
    </ToolCall>
  </div>
</template>

<style scoped>
.edit-review,
.edit-review__changes {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 10px;
}
.edit-review {
  padding: 14px;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius-lg);
  background: hsl(var(--panel) / var(--panel-alpha));
  font-size: 0.88rem;
}
.edit-review__summary {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  overflow-wrap: anywhere;
}
.edit-review__summary span {
  color: hsl(var(--muted));
}
.edit-review p,
.edit-review h4 {
  margin: 0;
}
.edit-review__cancel {
  justify-self: start;
}
</style>
