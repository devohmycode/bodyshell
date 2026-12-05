<script setup lang="ts">
// A strip of side-by-side choices where exactly one is on, to switch a view or a mode in place;
// unlike tabs, it holds no panels.
import { RadioGroupItem, RadioGroupRoot } from 'reka-ui'

defineProps<{
  options: { value: string, label: string }[]
  label: string
}>()

const model = defineModel<string>({ required: true })
</script>

<template>
  <RadioGroupRoot v-model="model" class="segmented" orientation="horizontal" :aria-label="label">
    <RadioGroupItem
      v-for="option in options"
      :key="option.value"
      class="segmented__item"
      :value="option.value"
    >
      {{ option.label }}
    </RadioGroupItem>
  </RadioGroupRoot>
</template>

<style scoped>
.segmented {
  display: inline-flex;
  padding: 3px;
  border-radius: 9px;
  background: hsl(var(--bg-deep));
  gap: 2px;
}

.segmented__item {
  padding: 6px 12px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: hsl(var(--muted));
  font-size: 0.8rem;
  transition: background 0.15s ease-out, color 0.15s ease-out;
}

.segmented__item:hover {
  color: hsl(var(--fg));
}

.segmented__item[data-state="checked"] {
  background: hsl(var(--panel));
  color: hsl(var(--fg));
}
</style>
