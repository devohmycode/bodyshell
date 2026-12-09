<script setup lang="ts">
// The parameters of a generation in compact chips: aspect ratio, resolution, duration, number of
// outputs, seed and frame rate. Each chip opens its choices; the aspect ratios are drawn at their
// proportions, the seed has a lock and a die. What the model does not take is greyed, with the
// reason. The settings and the model come from shared/generation.ts.
import { Dices, Lock, LockOpen } from '@lucide/vue'
import { RadioGroupItem, RadioGroupRoot } from 'reka-ui'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/ui/AppButton.vue'
import AppPopover from '@/components/ui/AppPopover.vue'
import AppTooltip from '@/components/ui/AppTooltip.vue'
import NumberField from '@/components/ui/NumberField.vue'
import {
  ASPECT_RATIOS,
  COUNTS,
  DURATIONS,
  FRAME_RATES,
  type GenerationModel,
  type GenerationSettings,
  randomSeed,
  RESOLUTIONS,
  resolutionLines,
  takes,
  takesValue,
} from './shared/generation'

const props = defineProps<{
  model: GenerationModel
  settings: GenerationSettings
  disabled?: boolean
}>()

/** The settings changed: only what changed. */
const emit = defineEmits<{ change: [change: Partial<GenerationSettings>] }>()

const { t } = useI18n()

type BarKey = 'aspectRatio' | 'resolution' | 'duration' | 'count' | 'seed' | 'fps'
const BAR: BarKey[] = ['aspectRatio', 'resolution', 'duration', 'count', 'seed', 'fps']

/** The values of a list, with those a model takes that the list lacks, in order. */
function valuesOf<T extends string | number>(
  standard: readonly T[],
  own: readonly T[] | undefined,
  order: (value: T) => number,
): T[] {
  return [...new Set([...standard, ...(own ?? [])])].sort((a, b) => order(a) - order(b))
}

const ratioOrder = (ratio: string) => {
  const [width = 1, height = 1] = ratio.split(':').map(Number)
  return -width / height
}

const choices = computed(() => ({
  aspectRatio: valuesOf(ASPECT_RATIOS, props.model.aspectRatios, ratioOrder),
  resolution: valuesOf(RESOLUTIONS, props.model.resolutions, resolutionLines),
  duration: valuesOf(DURATIONS, props.model.durations, (seconds) => seconds),
  count: [...COUNTS],
  fps: valuesOf(FRAME_RATES, props.model.frameRates, (fps) => fps),
}))

function chipText(key: BarKey): string {
  const { settings } = props
  switch (key) {
    case 'aspectRatio':
      return settings.aspectRatio
    case 'resolution':
      return settings.resolution
    case 'duration':
      return t('generation.params.seconds', { n: settings.duration })
    case 'count':
      return t('generation.params.outputs', { n: settings.count })
    case 'seed':
      return settings.seed === null
        ? t('generation.params.randomSeed')
        : t('generation.params.seed', { n: settings.seed })
    case 'fps':
      return t('generation.params.fps', { n: settings.fps })
  }
}

function valueText(key: 'aspectRatio' | 'resolution' | 'duration' | 'count' | 'fps', value: string | number): string {
  if (key === 'duration') return t('generation.params.seconds', { n: value })
  if (key === 'fps') return t('generation.params.fps', { n: value })
  return String(value)
}

function pick(key: 'aspectRatio' | 'resolution' | 'duration' | 'count' | 'fps', value: string) {
  const found = choices.value[key].find((item) => String(item) === value)
  if (found !== undefined) emit('change', { [key]: found })
}

function ratioBox(ratio: string) {
  const [width = 1, height = 1] = ratio.split(':').map(Number)
  const scale = 18 / Math.max(width, height)
  return { width: `${width * scale}px`, height: `${height * scale}px` }
}
</script>

<template>
  <div class="params" role="group" :aria-label="t('generation.params.params')">
    <template v-for="key in BAR" :key="key">
      <AppTooltip
        v-if="!takes(model, key)"
        :text="
          t('generation.params.untaken', {
            setting: t(`generation.params.settings.${key}`).toLocaleLowerCase(),
            model: model.label,
          })
        "
      >
        <button
          type="button"
          class="params__chip params__chip--untaken"
          aria-disabled="true"
          :aria-label="`${t(`generation.params.settings.${key}`)}: ${t('generation.params.untaken', { setting: t(`generation.params.settings.${key}`).toLocaleLowerCase(), model: model.label })}`"
        >
          {{ chipText(key) }}
        </button>
      </AppTooltip>
      <AppPopover v-else align="start" width="256px">
        <button
          type="button"
          class="params__chip"
          :disabled="disabled"
          :aria-label="`${t(`generation.params.settings.${key}`)}: ${chipText(key)}`"
        >
          <span v-if="key === 'aspectRatio'" class="params__ratio" aria-hidden="true">
            <span class="params__box" :style="ratioBox(settings.aspectRatio)" />
          </span>
          {{ chipText(key) }}
        </button>
        <template #content>
          <p class="params__title">{{ t(`generation.params.settings.${key}`) }}</p>
          <div v-if="key === 'seed'" class="params__seed">
            <NumberField
              v-if="settings.seed !== null"
              :model-value="settings.seed"
              :label="t('generation.params.settings.seed')"
              :min="0"
              :max="2147483647"
              :step="1"
              :format-options="{ useGrouping: false }"
              @update:model-value="emit('change', { seed: Math.max(0, Math.round($event)) })"
            />
            <p v-else class="params__hint">{{ t('generation.params.randomSeed') }}</p>
            <div class="params__row">
              <AppButton
                size="sm"
                :aria-pressed="settings.seed !== null"
                @click="emit('change', { seed: settings.seed === null ? randomSeed() : null })"
              >
                <Lock v-if="settings.seed !== null" :size="14" aria-hidden="true" />
                <LockOpen v-else :size="14" aria-hidden="true" />
                {{ t('generation.params.lockSeed') }}
              </AppButton>
              <AppButton size="sm" @click="emit('change', { seed: randomSeed() })">
                <Dices :size="14" aria-hidden="true" />
                {{ t('generation.params.rollSeed') }}
              </AppButton>
            </div>
          </div>
          <RadioGroupRoot
            v-else
            class="params__choices"
            :class="{ 'params__choices--grid': key === 'aspectRatio' }"
            :aria-label="t(`generation.params.settings.${key}`)"
            :model-value="String(settings[key])"
            @update:model-value="pick(key, String($event))"
          >
            <RadioGroupItem
              v-for="value in choices[key]"
              :key="String(value)"
              class="params__choice"
              :value="String(value)"
              :disabled="!takesValue(model, key, value)"
              :title="
                takesValue(model, key, value) ? undefined : t('generation.params.valueUntaken', { model: model.label })
              "
            >
              <span v-if="key === 'aspectRatio'" class="params__ratio" aria-hidden="true">
                <span class="params__box" :style="ratioBox(String(value))" />
              </span>
              {{ valueText(key, value) }}
            </RadioGroupItem>
          </RadioGroupRoot>
        </template>
      </AppPopover>
    </template>
  </div>
</template>

<style scoped>
.params {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
}

.params__chip {
  display: inline-flex;
  height: 28px;
  align-items: center;
  padding: 0 10px;
  border: 1px solid hsl(var(--line));
  border-radius: 999px;
  background: transparent;
  color: hsl(var(--fg));
  cursor: pointer;
  font-size: 0.8rem;
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  gap: 6px;
}

.params__chip:hover,
.params__chip[data-state='open'] {
  background: hsl(var(--input) / 70%);
}

.params__chip:focus-visible {
  box-shadow: 0 0 0 3px hsl(var(--accent) / 40%);
  outline: none;
}

.params__chip--untaken {
  border-style: dashed;
  color: hsl(var(--muted));
  cursor: not-allowed;
  opacity: 0.6;
}

.params__chip--untaken:hover {
  background: transparent;
}

.params__ratio {
  display: inline-grid;
  width: 20px;
  height: 20px;
  place-items: center;
}

.params__box {
  border: 1.5px solid currentcolor;
  border-radius: 2px;
}
</style>

<!-- Not scoped: the choices are rendered in a portal. -->
<style>
.params__title {
  margin: 0 0 8px;
  color: hsl(var(--muted));
  font-size: 0.75rem;
  font-weight: 600;
}

.params__choices {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.params__choices--grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
}

.params__choice {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 6px 8px;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius-sm);
  background: transparent;
  color: hsl(var(--fg));
  cursor: pointer;
  font-size: 0.8rem;
  font-variant-numeric: tabular-nums;
  gap: 6px;
}

.params__choices--grid .params__choice {
  flex-direction: column;
}

.params__choice:hover {
  background: hsl(var(--input) / 70%);
}

.params__choice:focus-visible {
  box-shadow: 0 0 0 3px hsl(var(--accent) / 40%);
  outline: none;
}

.params__choice[data-state='checked'] {
  border-color: hsl(var(--accent));
  background: hsl(var(--accent) / 14%);
}

.params__choice[data-disabled] {
  cursor: not-allowed;
  opacity: 0.4;
}

.params__seed {
  display: grid;
  gap: 8px;
}

.params__hint {
  margin: 0;
  font-size: 0.85rem;
}

.params__row {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
</style>
