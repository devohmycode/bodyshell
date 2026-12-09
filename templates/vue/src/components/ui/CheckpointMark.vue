<script setup lang="ts">
// A point of the conversation that can be gone back to: a bookmark, its label and a quiet detail, a
// line across, and a button that restores the work as it stood there (with `restorable`).
// After the Checkpoint history of assistant-ui (MIT) and the Checkpoint of AI Elements and AI Elements Vue
// (Apache 2.0).
import { Bookmark, Undo2 } from '@lucide/vue'
import AppButton from './AppButton.vue'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const props = withDefaults(
  defineProps<{
    /** What the point is. */
    label?: string
    /** The quiet rest of the line: an hour, a count of files. */
    detail?: string
    /** Shows a button that restores the work as it stood at this point. */
    restorable?: boolean
    /** True while the restoring is under way. */
    restoring?: boolean
  }>(),
  {},
)

const { t } = useI18n()
const labelText = computed(() => props.label ?? t('agents.checkpoint.label'))

const emit = defineEmits<{
  restore: []
}>()
</script>

<template>
  <div class="checkpoint">
    <Bookmark class="checkpoint__icon" :size="14" aria-hidden="true" />
    <span class="checkpoint__text">
      <span class="checkpoint__label">{{ labelText }}</span>
      <span v-if="detail" class="checkpoint__detail"> · {{ detail }}</span>
    </span>
    <span class="checkpoint__line" aria-hidden="true" />
    <AppButton v-if="restorable" variant="ghost" size="sm" :disabled="restoring" @click="emit('restore')">
      <Undo2 :size="13" aria-hidden="true" />
      {{ restoring ? t('agents.checkpoint.restoring') : t('agents.checkpoint.restore') }}
    </AppButton>
  </div>
</template>

<style scoped>
.checkpoint {
  display: flex;
  align-items: center;
  color: hsl(var(--muted));
  font-size: 0.75rem;
  gap: 8px;
}

.checkpoint__icon {
  flex: 0 0 auto;
}

.checkpoint__text {
  overflow: hidden;
  min-width: 0;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.checkpoint__label {
  font-weight: 500;
}

.checkpoint__detail {
  font-variant-numeric: tabular-nums;
}

.checkpoint__line {
  min-width: 16px;
  height: 1px;
  flex: 1;
  background: hsl(var(--line));
}
</style>
