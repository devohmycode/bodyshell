<script setup lang="ts">
// An agent asks before it acts: what it wants to do, how risky it is, the tool's arguments under a
// fold, and the answers once, always and no. Answered, the card folds to one line that stays in the
// conversation. "Always" shows only with `allowAlways`.
// After the Tool Approval of beUI (MIT).
import { Check, ChevronDown, ShieldAlert, ShieldCheck, ShieldQuestion, X } from '@lucide/vue'
import { CollapsibleContent, CollapsibleRoot, CollapsibleTrigger } from 'reka-ui'
import { useI18n } from 'vue-i18n'
import AppBadge from './AppBadge.vue'
import AppButton from './AppButton.vue'
import './shared/agent.css'

export type ApprovalStatus = 'pending' | 'approved' | 'denied'
export type ApprovalRisk = 'low' | 'medium' | 'high'

withDefaults(
  defineProps<{
    /** The tool's name, as the model calls it. */
    tool: string
    /** What the agent wants to do, in a sentence. */
    title: string
    description?: string
    /** The call's arguments, as text; they fold under "Show details". */
    parameters?: string
    risk?: ApprovalRisk
    status?: ApprovalStatus
    /** Offers to allow the tool for good. */
    allowAlways?: boolean
  }>(),
  {
    risk: 'low',
    status: 'pending',
  },
)

const { t } = useI18n()

const emit = defineEmits<{
  approve: []
  always: []
  deny: []
}>()

const RISKS = {
  low: { variant: 'neutral', icon: ShieldCheck },
  medium: { variant: 'warning', icon: ShieldQuestion },
  high: { variant: 'danger', icon: ShieldAlert },
} as const
</script>

<template>
  <!-- Once answered, the card folds to one line. -->
  <div v-if="status !== 'pending'" class="approval approval--resolved" :data-status="status">
    <component :is="status === 'approved' ? Check : X" :size="14" :stroke-width="3" aria-hidden="true" />
    <span class="approval__verdict">{{
      status === 'approved' ? t('agents.approval.allowed') : t('agents.approval.denied')
    }}</span>
    <span class="approval__tool">{{ tool }}</span>
    <span class="approval__rest">{{ title }}</span>
  </div>
  <div v-else class="approval" data-status="pending" role="group" :aria-label="title">
    <div class="approval__head">
      <component :is="RISKS[risk].icon" class="approval__shield" :data-risk="risk" :size="18" aria-hidden="true" />
      <div class="approval__text">
        <p class="approval__title">{{ title }}</p>
        <p v-if="description" class="approval__description">{{ description }}</p>
      </div>
      <AppBadge :variant="RISKS[risk].variant">{{ t(`agents.approval.risk.${risk}`) }}</AppBadge>
    </div>
    <CollapsibleRoot v-if="parameters !== undefined" class="approval__details">
      <CollapsibleTrigger class="approval__more">
        <span class="approval__tool">{{ tool }}</span>
        {{ t('agents.approval.details') }}
        <ChevronDown class="fold-chevron" :size="13" aria-hidden="true" />
      </CollapsibleTrigger>
      <CollapsibleContent class="fold">
        <pre class="code-box approval__box" tabindex="0">{{ parameters }}</pre>
      </CollapsibleContent>
    </CollapsibleRoot>
    <div class="approval__actions">
      <AppButton variant="ghost" size="sm" @click="emit('deny')">{{ t('agents.approval.deny') }}</AppButton>
      <AppButton v-if="allowAlways" size="sm" @click="emit('always')">{{ t('agents.approval.always') }}</AppButton>
      <AppButton variant="primary" size="sm" @click="emit('approve')">{{ t('agents.approval.once') }}</AppButton>
    </div>
  </div>
</template>

<style scoped>
.approval {
  display: grid;
  padding: 12px;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius-lg);
  background: hsl(var(--panel) / var(--panel-alpha));
  font-size: 0.88rem;
  gap: 10px;
  grid-template-columns: minmax(0, 1fr);
}

.approval--resolved {
  display: flex;
  align-items: center;
  padding: 7px 12px;
  color: hsl(var(--muted));
  gap: 8px;
}

.approval--resolved[data-status='approved'] svg {
  color: hsl(var(--success));
}

.approval--resolved[data-status='denied'] svg {
  color: hsl(var(--danger));
}

.approval__verdict {
  flex: 0 0 auto;
  color: hsl(var(--fg));
  font-weight: 500;
}

.approval__tool {
  flex: 0 0 auto;
  font-family: var(--font-mono);
  font-size: 0.78rem;
}

.approval__rest {
  overflow: hidden;
  min-width: 0;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* In a narrow place the risk's badge goes under the text. */
.approval__head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 6px 10px;
}

.approval__shield {
  flex: 0 0 auto;
  margin-top: 1px;
  color: hsl(var(--muted));
}

.approval__shield[data-risk='medium'] {
  color: hsl(var(--warning));
}

.approval__shield[data-risk='high'] {
  color: hsl(var(--danger));
}

.approval__text {
  min-width: 0;
  flex: 1 1 150px;
}

.approval__title,
.approval__description {
  margin: 0;
  overflow-wrap: anywhere;
}

.approval__title {
  font-weight: 500;
}

.approval__description {
  margin-top: 2px;
  color: hsl(var(--muted));
}

.approval__details {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
}

.approval__more {
  display: flex;
  width: fit-content;
  max-width: 100%;
  align-items: center;
  padding: 2px 0;
  border: 0;
  background: transparent;
  color: hsl(var(--muted));
  font-size: 0.8rem;
  gap: 6px;
}

.approval__more:hover {
  color: hsl(var(--fg));
}

.approval__box {
  max-height: 180px;
  padding: 10px;
  margin-top: 6px;
  border-radius: var(--radius);
}

.approval__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}
</style>
