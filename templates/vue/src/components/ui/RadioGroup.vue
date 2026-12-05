<script setup lang="ts">
// A set of radio buttons to choose one option: each has a label and an optional line under it, laid
// out in a column or in a row.
// After the catalogue of SIGMA-UI (MIT).
import { RadioGroupIndicator, RadioGroupItem, RadioGroupRoot } from 'reka-ui'
import { useId } from 'vue'

export interface RadioOption {
  value: string
  label: string
  description?: string
  disabled?: boolean
}

withDefaults(defineProps<{
  options: RadioOption[]
  label: string
  orientation?: 'vertical' | 'horizontal'
  disabled?: boolean
}>(), {
  orientation: 'vertical',
})

const model = defineModel<string>({ required: true })
const id = useId()
</script>

<template>
  <RadioGroupRoot
    v-model="model"
    class="radio"
    :orientation="orientation"
    :disabled="disabled"
    :aria-label="label"
  >
    <div v-for="(option, index) in options" :key="option.value" class="radio__option">
      <RadioGroupItem
        :id="`${id}-${index}`"
        class="radio__button"
        :value="option.value"
        :disabled="option.disabled"
        :aria-describedby="option.description ? `${id}-${index}-note` : undefined"
      >
        <RadioGroupIndicator class="radio__dot" />
      </RadioGroupItem>
      <div class="radio__text">
        <label class="radio__label" :for="`${id}-${index}`">{{ option.label }}</label>
        <span v-if="option.description" :id="`${id}-${index}-note`" class="radio__description">
          {{ option.description }}
        </span>
      </div>
    </div>
  </RadioGroupRoot>
</template>

<style scoped>
.radio {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.radio[data-orientation="horizontal"] {
  flex-flow: row wrap;
  gap: 10px 20px;
}

.radio__option {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.radio__button {
  display: grid;
  width: 18px;
  height: 18px;
  flex: 0 0 auto;
  padding: 0;
  border: 1px solid hsl(var(--muted) / 60%);
  margin-top: 1px;
  border-radius: 50%;
  background: hsl(var(--input) / 70%);
  place-items: center;
  transition: border-color 0.15s ease-out;
}

.radio__button[data-state="checked"] {
  border-color: hsl(var(--accent));
}

.radio__dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: hsl(var(--accent));
}

.radio__text {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.radio__label {
  color: hsl(var(--fg));
  font-size: 0.9rem;
}

.radio__description {
  color: hsl(var(--muted));
  font-size: 0.8rem;
}
</style>
