<script setup lang="ts">
// A checkbox with its label: a box that shows a check once ticked, a dash when mixed (some of what it
// stands for is ticked), and a label that ticks it too. A mixed box becomes ticked when clicked.
import { Check, Minus } from '@lucide/vue'
import { CheckboxIndicator, CheckboxRoot } from 'reka-ui'
import { useId } from 'vue'

defineProps<{
  label: string
  disabled?: boolean
}>()

/** Ticked, not ticked, or `'indeterminate'` for mixed. */
const model = defineModel<boolean | 'indeterminate'>({ required: true })
const id = useId()
</script>

<template>
  <div class="checkbox">
    <CheckboxRoot :id="id" v-model="model" class="checkbox__box" :disabled="disabled">
      <CheckboxIndicator class="checkbox__mark">
        <Minus v-if="model === 'indeterminate'" :size="13" :stroke-width="3" />
        <Check v-else :size="13" :stroke-width="3" />
      </CheckboxIndicator>
    </CheckboxRoot>
    <label class="checkbox__label" :for="id">{{ label }}</label>
  </div>
</template>

<style scoped>
.checkbox {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

.checkbox__box {
  display: grid;
  width: 18px;
  height: 18px;
  flex: 0 0 auto;
  padding: 0;
  border: 1px solid hsl(var(--muted) / 60%);
  border-radius: 5px;
  background: hsl(var(--input) / 70%);
  place-items: center;
  transition:
    background 0.15s ease-out,
    border-color 0.15s ease-out;
}

.checkbox__box[data-state='checked'],
.checkbox__box[data-state='indeterminate'] {
  border-color: hsl(var(--accent));
  background: hsl(var(--accent));
}

.checkbox__mark {
  display: grid;
  color: hsl(var(--accent-fg));
  place-items: center;
}

.checkbox__label {
  color: hsl(var(--fg));
  font-size: 0.9rem;
}
</style>
