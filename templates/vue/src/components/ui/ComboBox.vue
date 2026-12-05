<script setup lang="ts">
// A field that picks one option from a list: a labelled box where typing filters the choices, a
// button that shows them all, and a line when nothing matches.
// After the catalogue of SIGMA-UI (MIT).
import { Check, ChevronsUpDown } from '@lucide/vue'
import {
  ComboboxAnchor,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemIndicator,
  ComboboxPortal,
  ComboboxRoot,
  ComboboxTrigger,
  ComboboxViewport,
} from 'reka-ui'
import { computed, useId } from 'vue'
import { useI18n } from 'vue-i18n'
import './shared/field.css'
import './shared/popup.css'

export interface ComboOption {
  value: string
  label: string
  disabled?: boolean
}

const props = withDefaults(defineProps<{
  options: ComboOption[]
  label: string
  placeholder?: string
  /** Shown when nothing matches what was typed. */
  emptyText?: string
  disabled?: boolean
}>(), {
})

const { t } = useI18n()
const placeholderText = computed(() => props.placeholder ?? t('controls.combo.placeholder'))
const emptyTextText = computed(() => props.emptyText ?? t('controls.combo.empty'))

/** The value of the option chosen. */
const model = defineModel<string | undefined>({ required: true })
const id = useId()

function labelOf(value: unknown) {
  return props.options.find(option => option.value === value)?.label ?? ''
}
</script>

<template>
  <div class="field">
    <label class="field__label" :for="id">{{ label }}</label>
    <ComboboxRoot v-model="model" class="combo" :disabled="disabled" open-on-click>
      <ComboboxAnchor class="field__box combo__box">
        <ComboboxInput
          :id="id"
          class="field__input"
          :display-value="labelOf"
          :placeholder="placeholderText"
        />
        <ComboboxTrigger class="combo__trigger" :aria-label="t('controls.combo.showChoices')">
          <ChevronsUpDown :size="15" />
        </ComboboxTrigger>
      </ComboboxAnchor>
      <ComboboxPortal>
        <ComboboxContent class="popup popup--menu combo__list" position="popper" :side-offset="6">
          <ComboboxViewport>
            <ComboboxEmpty class="popup__empty">{{ emptyTextText }}</ComboboxEmpty>
            <ComboboxItem
              v-for="option in options"
              :key="option.value"
              class="popup__item combo__item"
              :value="option.value"
              :text-value="option.label"
              :disabled="option.disabled"
            >
              {{ option.label }}
              <ComboboxItemIndicator class="combo__check">
                <Check :size="14" :stroke-width="3" />
              </ComboboxItemIndicator>
            </ComboboxItem>
          </ComboboxViewport>
        </ComboboxContent>
      </ComboboxPortal>
    </ComboboxRoot>
  </div>
</template>

<style scoped>
.combo__box {
  padding-right: 4px;
}

.combo__trigger {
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
}

.combo__trigger:hover:not(:disabled) {
  background: hsl(var(--fg) / 10%);
}
</style>

<!-- Not scoped: the list is rendered in a portal. -->
<style>
.combo__list {
  width: var(--reka-combobox-trigger-width);
  max-height: min(280px, var(--reka-combobox-content-available-height));
  overflow: auto;
}

.combo__item {
  justify-content: space-between;
}

.combo__check {
  display: inline-flex;
  color: hsl(var(--accent));
}
</style>
