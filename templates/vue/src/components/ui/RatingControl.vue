<script setup lang="ts">
// A row of stars to rate with, five by default, by pointer or keyboard. Choosing the current rating
// again clears it (with `clearable`).
// After the catalogue of SIGMA-UI (MIT).
import { Star } from '@lucide/vue'
import { RatingItem, RatingItemIndicator, RatingRoot } from 'reka-ui'
import { useI18n } from 'vue-i18n'

withDefaults(
  defineProps<{
    label: string
    /** How many stars there are. */
    max?: number
    /** Choosing the current rating again clears it. */
    clearable?: boolean
    disabled?: boolean
  }>(),
  {
    max: 5,
  },
)

const { t } = useI18n()

const model = defineModel<number>({ required: true })
</script>

<template>
  <RatingRoot
    v-slot="{ items }"
    v-model="model"
    class="rating"
    :length="max"
    :clearable="clearable"
    :disabled="disabled"
    :aria-label="label"
  >
    <RatingItem v-for="item in items" :key="item" v-slot="{ steps }" class="rating__item" :item="item">
      <RatingItemIndicator
        v-for="step in steps"
        :key="step"
        class="rating__star"
        :step="step"
        :aria-label="t('controls.rating.value', { step, max })"
      >
        <Star :size="20" aria-hidden="true" />
      </RatingItemIndicator>
    </RatingItem>
  </RatingRoot>
</template>

<style scoped>
.rating {
  display: inline-flex;
  align-items: center;
  gap: 2px;
}

.rating__item {
  position: relative;
  display: inline-flex;
}

/* The stars are drawn by nested parts that the scope does not reach: `:deep`
   styles them from the control's root. */
.rating :deep(.rating__star) {
  display: inline-flex;
  padding: 2px;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: hsl(var(--muted) / 70%);
  cursor: pointer;
  transition: color 0.12s ease-out;
}

.rating :deep(.rating__star[data-state='active']) {
  color: hsl(var(--warning));
}

.rating :deep(.rating__star[data-state='active'] svg) {
  fill: currentcolor;
}

.rating[data-disabled] :deep(.rating__star) {
  cursor: default;
  opacity: 0.5;
}
</style>
