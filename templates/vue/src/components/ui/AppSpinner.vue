<script setup lang="ts">
// A small spinning ring that says something is loading, with a label for a screen reader and a size
// of your choice.
// After the catalogue of SIGMA-UI (MIT).
import { LoaderCircle } from '@lucide/vue'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const props = withDefaults(
  defineProps<{
    size?: number
    /** What a screen reader announces. */
    label?: string
  }>(),
  {
    size: 16,
  },
)

const { t } = useI18n()
const labelText = computed(() => props.label ?? t('controls.spinner.label'))
</script>

<template>
  <LoaderCircle class="spinner" role="status" :aria-label="labelText" :size="size" />
</template>

<style scoped>
.spinner {
  flex: 0 0 auto;
  animation: spinner-turn 0.9s linear infinite;
}

@keyframes spinner-turn {
  to {
    transform: rotate(360deg);
  }
}

/* A spinner that stands still says nothing: it turns slowly instead. */
@media (prefers-reduced-motion: reduce) {
  .spinner {
    animation-duration: 3s;
  }
}
</style>
