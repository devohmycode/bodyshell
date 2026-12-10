<script setup lang="ts">
// The generation models of a catalogue, with what each one makes and its price: the modes, the
// longest output, the highest resolution. A deprecated model is marked; an unavailable one, or one
// that needs a paid plan, cannot be chosen. Only the models of a mode are listed when one is given.
// The catalogue comes from shared/generation.ts.
import { ChevronDown } from '@lucide/vue'
import {
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuRoot,
  DropdownMenuTrigger,
} from 'reka-ui'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import AppBadge from '@/components/ui/AppBadge.vue'
import { type GenerationMode, type GenerationModel, highest, isChoosable, longest } from './shared/generation'
import './shared/popup.css'

const props = defineProps<{
  models: GenerationModel[]
  /** Lists only the models of this mode. */
  mode?: GenerationMode
  disabled?: boolean
}>()

/** The id of the model in use. */
const model = defineModel<string>({ required: true })

const { t, locale } = useI18n()
const listed = computed(() =>
  props.mode === undefined
    ? props.models
    : props.models.filter((item) => item.modes.includes(props.mode as GenerationMode)),
)
const current = computed(() => props.models.find((item) => item.id === model.value))
const BADGES = { deprecated: 'warning', unavailable: 'outline', paid: 'neutral' } as const

function money(amount: number, unit: string): string {
  const text = amount.toLocaleString(locale.value)
  return unit === 'credits' ? t('generation.queue.credits', { amount: text }, amount) : `${text} ${unit}`
}

/** What a model makes and up to where, and its price, in one line. */
function abilities(item: GenerationModel): string {
  const seconds = longest(item)
  const resolution = highest(item)
  const parts = [
    item.modes.map((mode) => t(`generation.models.modes.${mode}`)).join(', '),
    seconds === null ? null : t('generation.models.upTo', { seconds }),
    resolution,
    item.pricing === undefined
      ? null
      : t(item.pricing.per === 'second' ? 'generation.models.perSecond' : 'generation.models.perOutput', {
          price: money(item.pricing.amount, item.pricing.unit),
        }),
  ]
  return parts.filter((part): part is string => part !== null).join(' · ')
}
</script>

<template>
  <DropdownMenuRoot>
    <DropdownMenuTrigger
      class="model-picker"
      :disabled="disabled"
      :aria-label="current ? `${t('generation.models.model')}, ${current.label}` : t('generation.models.model')"
    >
      <span class="model-picker__name">{{ current?.label ?? t('generation.models.model') }}</span>
      <span v-if="current?.status === 'deprecated'" class="model-picker__dot" aria-hidden="true" />
      <ChevronDown :size="14" aria-hidden="true" />
    </DropdownMenuTrigger>
    <DropdownMenuPortal>
      <DropdownMenuContent class="popup popup--menu model-picker__menu" align="start" :side-offset="6">
        <DropdownMenuLabel class="model-picker__label">
          {{ mode ? t(`generation.models.modes.${mode}`) : t('generation.models.model') }}
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup v-model="model">
          <DropdownMenuRadioItem
            v-for="item in listed"
            :key="item.id"
            class="popup__item model-picker__item"
            :value="item.id"
            :disabled="!isChoosable(item)"
          >
            <span class="model-picker__head">
              <span class="model-picker__title">{{ item.label }}</span>
              <span class="model-picker__provider">{{ item.provider }}</span>
              <AppBadge v-if="item.status && item.status !== 'available'" :variant="BADGES[item.status]">
                {{ t(`generation.models.status.${item.status}`) }}
              </AppBadge>
            </span>
            <span v-if="item.description" class="model-picker__line">{{ item.description }}</span>
            <span class="model-picker__line">{{ abilities(item) }}</span>
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenuPortal>
  </DropdownMenuRoot>
</template>

<style scoped>
.model-picker {
  display: inline-flex;
  max-width: 100%;
  min-width: 0;
  height: 28px;
  align-items: center;
  padding: 0 8px;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: hsl(var(--fg));
  cursor: pointer;
  font-size: 0.8rem;
  font-weight: 600;
  gap: 6px;
}

.model-picker:hover,
.model-picker[data-state='open'] {
  background: hsl(var(--input) / 70%);
}

.model-picker:focus-visible {
  box-shadow: 0 0 0 3px hsl(var(--accent) / 40%);
  outline: none;
}

.model-picker:disabled {
  opacity: 0.5;
}

.model-picker__name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.model-picker__dot {
  width: 6px;
  height: 6px;
  flex: 0 0 auto;
  border-radius: 50%;
  background: hsl(var(--warning));
}
</style>

<!-- Not scoped: the menu is rendered in a portal. -->
<style>
.model-picker__menu {
  width: 320px;
}

.model-picker__label {
  padding: 4px 8px;
  color: hsl(var(--muted));
  font-size: 0.75rem;
}

.model-picker__item {
  display: grid;
  align-items: start;
  gap: 2px;
}

.model-picker__item[data-state='checked'] {
  box-shadow: inset 2px 0 0 hsl(var(--accent));
}

.model-picker__head {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 6px;
}

.model-picker__title {
  font-weight: 600;
}

.model-picker__provider {
  flex: 1;
  color: hsl(var(--muted));
  font-size: 0.75rem;
}

.model-picker__line {
  overflow: hidden;
  color: hsl(var(--muted));
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
