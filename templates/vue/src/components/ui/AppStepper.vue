<script setup lang="ts">
// The steps of a task in order: numbered markers joined by lines, each with a title and a line of
// detail, and a check on the steps done. Horizontal or vertical; by default one cannot jump past
// the next step.
// After the catalogue of SIGMA-UI (MIT).
import { Check } from '@lucide/vue'
import {
  StepperDescription,
  StepperIndicator,
  StepperItem,
  StepperRoot,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from 'reka-ui'
import { useI18n } from 'vue-i18n'

export interface StepEntry {
  title: string
  description?: string
}

withDefaults(defineProps<{
  steps: StepEntry[]
  label: string
  /** Steps are taken in order: one cannot jump past the next one. */
  linear?: boolean
  orientation?: 'horizontal' | 'vertical'
}>(), {
  linear: true,
  orientation: 'horizontal',
})

const { t } = useI18n()

/** The step in progress, counted from 1. */
const model = defineModel<number>({ required: true })
</script>

<template>
  <StepperRoot
    v-model="model"
    class="stepper"
    :linear="linear"
    :orientation="orientation"
    :announce="(current, total) => t('controls.stepper.announce', { current, total })"
    :aria-label="label"
  >
    <StepperItem
      v-for="(step, index) in steps"
      :key="index"
      v-slot="{ state }"
      class="stepper__item"
      :step="index + 1"
    >
      <!-- The parts are spans: a button holds no heading and no paragraph. -->
      <StepperTrigger class="stepper__trigger">
        <StepperIndicator as="span" class="stepper__indicator">
          <Check v-if="state === 'completed'" :size="14" :stroke-width="3" aria-hidden="true" />
          <template v-else>{{ index + 1 }}</template>
        </StepperIndicator>
        <span class="stepper__text">
          <StepperTitle as="span" class="stepper__title">{{ step.title }}</StepperTitle>
          <StepperDescription v-if="step.description" as="span" class="stepper__description">
            {{ step.description }}
          </StepperDescription>
        </span>
      </StepperTrigger>
      <StepperSeparator v-if="index < steps.length - 1" class="stepper__separator" />
    </StepperItem>
  </StepperRoot>
</template>

<style scoped>
.stepper {
  display: flex;
  container-type: inline-size;
  gap: 10px;
}

.stepper[data-orientation="vertical"] {
  flex-direction: column;
}

.stepper__item {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 10px;
}

/* Each step takes the room of its text, and the lines between them share the rest. Reka UI adds its
   announcement after the steps, so the last step is the one no other step follows. */
.stepper[data-orientation="horizontal"] .stepper__item:has(~ .stepper__item) {
  flex: 1 1 auto;
}

.stepper[data-orientation="vertical"] .stepper__item {
  flex-direction: column;
  align-items: flex-start;
}

.stepper__trigger {
  display: flex;
  min-width: 0;
  align-items: center;
  padding: 4px;
  border: 0;
  border-radius: var(--radius);
  background: transparent;
  color: hsl(var(--fg));
  gap: 10px;
  text-align: start;
}

.stepper__indicator {
  display: grid;
  width: 26px;
  height: 26px;
  flex: 0 0 auto;
  border: 1px solid hsl(var(--line));
  border-radius: 50%;
  background: hsl(var(--input) / 70%);
  color: hsl(var(--muted));
  font-size: 0.8rem;
  font-weight: 600;
  place-items: center;
  transition: background 0.15s ease-out, border-color 0.15s ease-out;
}

.stepper__item[data-state="active"] .stepper__indicator,
.stepper__item[data-state="completed"] .stepper__indicator {
  border-color: hsl(var(--accent));
  background: hsl(var(--accent));
  color: hsl(var(--accent-fg));
}

.stepper__text {
  display: flex;
  min-width: 0;
  flex-direction: column;
}

.stepper__title {
  font-size: 0.88rem;
  font-weight: 500;
}

.stepper__item[data-state="inactive"] .stepper__title {
  color: hsl(var(--muted));
}

.stepper__description {
  color: hsl(var(--muted));
  font-size: 0.78rem;
}

.stepper__separator {
  background: hsl(var(--line));
  transition: background 0.15s ease-out;
}

.stepper__item[data-state="completed"] .stepper__separator {
  background: hsl(var(--accent));
}

.stepper[data-orientation="horizontal"] .stepper__separator {
  min-width: 16px;
  height: 2px;
  flex: 1;
}

.stepper[data-orientation="vertical"] .stepper__separator {
  width: 2px;
  height: 18px;
  margin-left: 16px;
}

/* In a narrow place, a row of steps keeps the name of the step in progress
   and shows the others as their number alone. */
@container (max-width: 480px) {
  .stepper[data-orientation="horizontal"] .stepper__description,
  .stepper[data-orientation="horizontal"] .stepper__item:not([data-state="active"]) .stepper__text {
    display: none;
  }
}
</style>
