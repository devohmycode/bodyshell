<script setup lang="ts">
// The bar that asks for a generation: the prompt, the mode, the model, the parameters and the
// Generate button with the cost before sending. It says why Generate is unavailable (empty or too
// long a prompt, a model that cannot be chosen, a balance too low), shows a refusal by moderation
// with the prompt kept, and can improve the prompt, to accept or undo. Changing the model adjusts the
// settings it takes and greys the others (shared/generation.ts).
import { ShieldAlert, Sparkles, Undo2, WandSparkles } from '@lucide/vue'
import { computed, nextTick, ref, shallowRef, useId, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/ui/AppButton.vue'
import AppSpinner from '@/components/ui/AppSpinner.vue'
import GenerationParams from '@/components/ui/GenerationParams.vue'
import ModelPicker from '@/components/ui/ModelPicker.vue'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'
import {
  chooseMode,
  composerIssue,
  estimateCost,
  fitSettings,
  type GenerationMode,
  type GenerationModel,
  type GenerationSettings,
  modesOf,
  toRequest,
} from './shared/generation'
import type { GenerationRequest } from './shared/jobs'

const props = withDefaults(
  defineProps<{
    models: GenerationModel[]
    /** Rewrites a prompt, such as through a language model; without it, no Improve button. */
    improve?: (prompt: string) => Promise<string>
    /** Why moderation refused the last request; the prompt stays to be edited. */
    blocked?: string | null
    /** What the user has left to spend; Generate waits when the cost is higher. */
    balance?: { amount: number; unit: string } | null
    /** A request is being sent: Generate waits. */
    busy?: boolean
  }>(),
  {
    improve: undefined,
    blocked: null,
    balance: null,
    busy: false,
  },
)

const settings = defineModel<GenerationSettings>({ required: true })

/** The request to send, with the model that makes it: its `adapter` names the queue's adapter. */
const emit = defineEmits<{ generate: [request: GenerationRequest, model: GenerationModel] }>()

const { t, locale } = useI18n()
const field = ref<HTMLTextAreaElement>()
const hint = useId()
const improving = ref(false)
const proposal = shallowRef<{ before: string; after: string } | null>(null)
const undo = shallowRef<{ before: string; after: string } | null>(null)
const news = shallowRef({ id: 0, text: '' })
const model = computed(() => props.models.find((candidate) => candidate.id === settings.value.modelId))
const modes = computed(() => modesOf(props.models))
const issue = computed(() => composerIssue(settings.value, model.value, props.balance))
const cost = computed(() => (model.value === undefined ? null : estimateCost(model.value, settings.value)))
const max = computed(() => model.value?.maxPromptLength)

const LINE = 24
// The field is as high as its text, from two lines to ten.
watch(
  () => settings.value.prompt,
  async () => {
    await nextTick()
    const element = field.value
    if (element === undefined) return
    element.style.height = 'auto'
    element.style.height = `${Math.min(Math.max(element.scrollHeight, 2 * LINE), 10 * LINE)}px`
  },
  { immediate: true },
)

function change(next: Partial<GenerationSettings>) {
  settings.value = { ...settings.value, ...next }
}

function money(amount: number, unit: string): string {
  const text = amount.toLocaleString(locale.value)
  return unit === 'credits' ? t('generation.queue.credits', { amount: text }, amount) : `${text} ${unit}`
}

/** The cost on the button: its total, then the rate, the seconds and the outputs it counts. */
const costText = computed(() => {
  const estimate = cost.value
  if (estimate === null) return ''
  const total = money(estimate.amount, estimate.unit)
  const detail = [
    estimate.seconds === null ? null : `${estimate.rate.toLocaleString(locale.value)} × ${estimate.seconds} s`,
    estimate.count > 1 ? `× ${estimate.count}` : null,
  ].filter((part): part is string => part !== null)
  return detail.length === 0 ? total : t('generation.composer.cost', { total, detail: detail.join(' ') })
})

function pickModel(id: string) {
  const next = props.models.find((candidate) => candidate.id === id)
  if (next === undefined) return
  const fitted = fitSettings(settings.value, next)
  settings.value = fitted.settings
  const adjusted = fitted.changed.filter((key) => key !== 'model' && key !== 'mode')
  if (adjusted.length > 0) {
    const names = adjusted.map((key) => t(`generation.params.settings.${key}`)).join(', ')
    news.value = { id: news.value.id + 1, text: t('generation.composer.adjusted', { settings: names }) }
  }
}

function generate() {
  if (issue.value !== null || props.busy || model.value === undefined) return
  emit('generate', toRequest(settings.value, model.value), model.value)
}

async function runImprove() {
  if (props.improve === undefined || settings.value.prompt.trim() === '') return
  improving.value = true
  try {
    const after = await props.improve(settings.value.prompt)
    proposal.value = { before: settings.value.prompt, after }
  } finally {
    improving.value = false
  }
}

function accept() {
  const chosen = proposal.value
  if (chosen === null) return
  change({ prompt: chosen.after })
  undo.value = chosen
  proposal.value = null
}

function takeBack() {
  if (undo.value === null) return
  change({ prompt: undo.value.before })
  undo.value = null
}

function onInput(event: Event) {
  change({ prompt: (event.target as HTMLTextAreaElement).value })
  undo.value = null
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
    event.preventDefault()
    generate()
  }
}
</script>

<template>
  <div class="composer">
    <SegmentedControl
      v-if="modes.length > 1"
      class="composer__modes"
      :model-value="settings.mode"
      :options="modes.map((mode) => ({ value: mode, label: t(`generation.models.modes.${mode}`) }))"
      :label="t('generation.composer.mode')"
      @update:model-value="settings = chooseMode(settings, models, $event as GenerationMode)"
    />
    <textarea
      ref="field"
      class="composer__field"
      :aria-label="t('generation.composer.prompt')"
      :aria-describedby="hint"
      :aria-invalid="issue === 'too-long' || undefined"
      :placeholder="t('generation.composer.placeholder')"
      :value="settings.prompt"
      @input="onInput"
      @keydown="onKeydown"
    />
    <div v-if="proposal" class="composer__proposal">
      <p class="composer__caption">{{ t('generation.composer.before') }}</p>
      <p class="composer__before">{{ proposal.before }}</p>
      <p class="composer__caption">{{ t('generation.composer.after') }}</p>
      <p class="composer__after">{{ proposal.after }}</p>
      <div class="composer__row">
        <AppButton variant="primary" size="sm" @click="accept">{{ t('generation.composer.accept') }}</AppButton>
        <AppButton variant="ghost" size="sm" @click="proposal = null">{{ t('generation.composer.discard') }}</AppButton>
      </div>
    </div>
    <!-- What goes with the prompt, between it and the bar: the reference slots. -->
    <slot />
    <div v-if="blocked" role="alert" class="composer__blocked">
      <ShieldAlert :size="16" aria-hidden="true" />
      <p><strong>{{ t('generation.composer.blocked') }}</strong> {{ blocked }}</p>
    </div>
    <div class="composer__bar">
      <ModelPicker
        :model-value="settings.modelId"
        :models="models"
        :mode="settings.mode"
        @update:model-value="pickModel"
      />
      <GenerationParams v-if="model" :model="model" :settings="settings" @change="change" />
      <span class="composer__spacer" />
      <template v-if="improve">
        <AppButton v-if="undo" variant="ghost" size="sm" @click="takeBack">
          <Undo2 :size="14" aria-hidden="true" />{{ t('generation.composer.undo') }}
        </AppButton>
        <AppButton
          v-else
          variant="ghost"
          size="sm"
          :disabled="improving || settings.prompt.trim() === ''"
          @click="runImprove"
        >
          <AppSpinner v-if="improving" :size="14" :label="t('generation.composer.improving')" />
          <WandSparkles v-else :size="14" aria-hidden="true" />
          {{ t('generation.composer.improve') }}
        </AppButton>
      </template>
      <AppButton
        variant="primary"
        size="sm"
        :disabled="issue !== null || busy"
        :aria-describedby="hint"
        @click="generate"
      >
        <Sparkles :size="14" aria-hidden="true" />
        {{ t('generation.composer.generate') }}
        <span v-if="costText" class="composer__cost">· {{ costText }}</span>
      </AppButton>
    </div>
    <p :id="hint" class="composer__hint" :class="{ 'composer__hint--issue': issue !== null && issue !== 'empty' }">
      <span>{{
        issue === null || issue === 'empty'
          ? t('generation.composer.shortcut')
          : t(`generation.composer.issues.${issue}`)
      }}</span>
      <span v-if="max !== undefined && settings.prompt.length > max * 0.8" class="composer__length">
        {{ t('generation.composer.length', { count: settings.prompt.length, max }) }}
      </span>
    </p>
    <div aria-live="polite" class="visually-hidden">
      <span v-if="news.text !== ''" :key="news.id">{{ news.text }}</span>
    </div>
  </div>
</template>

<style scoped>
.composer {
  display: grid;
  padding: 10px;
  border: 1px solid hsl(var(--field-line));
  border-radius: var(--radius-lg);
  background: hsl(var(--panel) / var(--panel-alpha, 100%));
  gap: 8px;
}

.composer__modes {
  max-width: 100%;
  overflow-x: auto;
}

.composer__modes :deep(*) {
  flex-shrink: 0;
  white-space: nowrap;
}

.composer:focus-within {
  box-shadow: 0 0 0 3px hsl(var(--accent) / 25%);
}

.composer__field {
  width: 100%;
  box-sizing: border-box;
  padding: 0 4px;
  border: 0;
  background: transparent;
  color: hsl(var(--fg));
  font: inherit;
  font-size: 0.9rem;
  line-height: 24px;
  outline: none;
  resize: none;
}

.composer__field::placeholder {
  color: hsl(var(--muted));
}

.composer__proposal {
  display: grid;
  padding: 8px;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius);
  background: hsl(var(--input) / 50%);
  font-size: 0.85rem;
  gap: 4px;
}

.composer__proposal p {
  margin: 0;
}

.composer__caption {
  color: hsl(var(--muted));
  font-size: 0.75rem;
}

.composer__before {
  color: hsl(var(--muted));
  text-decoration: line-through;
}

.composer__row,
.composer__bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
}

.composer__blocked {
  display: flex;
  align-items: flex-start;
  padding: 8px;
  border-radius: var(--radius);
  background: hsl(var(--warning) / 12%);
  font-size: 0.85rem;
  gap: 8px;
}

.composer__blocked p {
  margin: 0;
}

.composer__spacer {
  flex: 1;
}

.composer__cost {
  font-variant-numeric: tabular-nums;
  font-weight: 400;
  opacity: 0.85;
}

.composer__hint {
  display: flex;
  flex-wrap: wrap;
  padding: 0 4px;
  margin: 0;
  color: hsl(var(--muted));
  column-gap: 12px;
  font-size: 0.75rem;
}

.composer__hint--issue {
  color: hsl(var(--danger));
}

.composer__length {
  font-variant-numeric: tabular-nums;
}
</style>
