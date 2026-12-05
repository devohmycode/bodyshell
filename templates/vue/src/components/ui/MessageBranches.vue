<script setup lang="ts">
// A reply that was asked again has several versions: two arrows step through them, around the place
// of the one in view ("2 / 3"). Nothing is drawn while there is a single version.
// After the Message branches of assistant-ui (MIT) and of AI Elements and AI Elements Vue (Apache 2.0).
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import './shared/agent.css'

const props = defineProps<{
  /** How many versions the reply has; with a single one, nothing is drawn. */
  count: number
}>()

const { t } = useI18n()

/** The version in view, counted from 0. */
const index = defineModel<number>({ required: true })

const current = computed(() => Math.min(Math.max(index.value, 0), props.count - 1))
const position = computed(() => t('agents.branches.position', { current: current.value + 1, count: props.count }))
</script>

<template>
  <div v-if="count > 1" class="branches" role="group" :aria-label="position">
    <button
      type="button"
      class="icon-btn"
      :aria-label="t('agents.branches.previous')"
      :title="t('agents.branches.previous')"
      :disabled="current === 0"
      @click="index = current - 1"
    >
      <ChevronLeft :size="14" aria-hidden="true" />
    </button>
    <span class="branches__place" aria-hidden="true">{{ current + 1 }} / {{ count }}</span>
    <button
      type="button"
      class="icon-btn"
      :aria-label="t('agents.branches.next')"
      :title="t('agents.branches.next')"
      :disabled="current === count - 1"
      @click="index = current + 1"
    >
      <ChevronRight :size="14" aria-hidden="true" />
    </button>
    <span class="visually-hidden" role="status">{{ position }}</span>
  </div>
</template>

<style scoped>
.branches {
  display: inline-flex;
  align-items: center;
  color: hsl(var(--muted));
  font-size: 0.75rem;
}

.branches__place {
  min-width: 32px;
  font-variant-numeric: tabular-nums;
  text-align: center;
}

.branches :disabled {
  opacity: 0.4;
}
</style>
