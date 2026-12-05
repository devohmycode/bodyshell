<script setup lang="ts">
// A number field with its label: minus and plus buttons around the figure, bounds and a step, a
// number format (percent, currency…) and a hint under it.
// After the catalogue of SIGMA-UI (MIT).
import { Minus, Plus } from '@lucide/vue'
import {
  NumberFieldDecrement,
  NumberFieldIncrement,
  NumberFieldInput,
  NumberFieldRoot,
} from 'reka-ui'
import { useId } from 'vue'
import { useI18n } from 'vue-i18n'
import './shared/field.css'

withDefaults(defineProps<{
  label: string
  min?: number
  max?: number
  step?: number
  /** How the number is written, for instance `{ style: 'percent' }`. */
  formatOptions?: Intl.NumberFormatOptions
  /** The language whose number format is used. */
  locale?: string
  hint?: string
  disabled?: boolean
}>(), {
})

const { t, locale: i18nLocale } = useI18n()

const model = defineModel<number>({ required: true })
const id = useId()
</script>

<template>
  <div class="field">
    <label class="field__label" :for="id">{{ label }}</label>
    <NumberFieldRoot
      :id="id"
      v-model="model"
      class="field__box number"
      :min="min"
      :max="max"
      :step="step"
      :format-options="formatOptions"
      :locale="locale ?? i18nLocale"
      :disabled="disabled"
    >
      <NumberFieldDecrement class="number__step" :aria-label="t('controls.number.decrease')">
        <Minus :size="14" />
      </NumberFieldDecrement>
      <NumberFieldInput
        class="field__input number__input"
        :aria-describedby="hint ? `${id}-note` : undefined"
      />
      <NumberFieldIncrement class="number__step" :aria-label="t('controls.number.increase')">
        <Plus :size="14" />
      </NumberFieldIncrement>
    </NumberFieldRoot>
    <p v-if="hint" :id="`${id}-note`" class="field__note">{{ hint }}</p>
  </div>
</template>

<style scoped>
.number {
  padding: 0 3px;
  gap: 2px;
}

.number__input {
  text-align: center;
  font-variant-numeric: tabular-nums;
}

.number__step {
  display: grid;
  width: 26px;
  height: 26px;
  flex: 0 0 auto;
  padding: 0;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: hsl(var(--icon));
  place-items: center;
  transition: background 0.15s ease-out;
}

.number__step:hover:not(:disabled) {
  background: hsl(var(--fg) / 10%);
  color: hsl(var(--fg));
}
</style>
