<script setup lang="ts">
// What to ask next, as a row of chips: a press on one hands its text back to be sent.
// After the AI components of affectUI and beUI (MIT).
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
const props = withDefaults(
  defineProps<{
    /** The prompts offered, as they will be sent. */
    items: string[]
    label?: string
  }>(),
  {},
)

const { t } = useI18n()
const labelText = computed(() => props.label ?? t('agents.suggestions.label'))

const emit = defineEmits<{
  select: [text: string]
}>()
</script>

<template>
  <div class="suggestions" role="group" :aria-label="labelText">
    <button v-for="item in items" :key="item" type="button" class="suggestions__chip" @click="emit('select', item)">
      {{ item }}
    </button>
  </div>
</template>

<style scoped>
.suggestions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.suggestions__chip {
  max-width: 100%;
  padding: 5px 12px;
  border: 1px solid hsl(var(--line));
  border-radius: 999px;
  background: transparent;
  font-size: 0.82rem;
  overflow-wrap: anywhere;
  text-align: start;
  transition:
    background 0.15s ease-out,
    border-color 0.15s ease-out;
}

.suggestions__chip:hover {
  border-color: hsl(var(--fg) / 30%);
  background: hsl(var(--fg) / 7%);
}
</style>
