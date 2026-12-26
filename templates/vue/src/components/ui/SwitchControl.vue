<script setup lang="ts">
// A switch for a setting that applies at once: a track and a thumb that slides. Disabled, it
// fades and takes no click.
defineProps<{
  modelValue: boolean
  label: string
  disabled?: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()
</script>

<template>
  <button
    class="switch"
    type="button"
    role="switch"
    :aria-checked="modelValue"
    :aria-label="label"
    :disabled="disabled"
    @click="emit('update:modelValue', !modelValue)"
  >
    <span class="switch__thumb" />
  </button>
</template>

<style scoped>
.switch {
  width: 38px;
  height: 22px;
  padding: 2px;
  border: 0;
  border-radius: 999px;
  background: hsl(var(--field-line));
  transition: background 0.15s ease;
}

.switch[aria-checked='true'] {
  background: hsl(var(--accent));
}

.switch:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.switch__thumb {
  display: block;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: white;
  box-shadow: 0 1px 2px hsl(0 0% 0% / 35%);
  transition: transform 0.15s ease;
}

.switch[aria-checked='true'] .switch__thumb {
  transform: translateX(16px);
}
</style>
