<script setup lang="ts">
// A labelled field for one line of text: text, search, email, password or url, with a hint or an
// error message under it and room before the text for an icon or a button.
import { useId } from 'vue'
import './shared/field.css'

defineProps<{
  label: string
  placeholder?: string
  hint?: string
  error?: string
  type?: 'text' | 'search' | 'email' | 'password' | 'url'
  disabled?: boolean
}>()

const model = defineModel<string>({ required: true })
const id = useId()
</script>

<template>
  <div class="field field--text">
    <label class="field__label" :for="id">{{ label }}</label>
    <div class="field__box" :class="{ 'field__box--invalid': error }">
      <slot name="leading" />
      <input
        :id="id"
        v-model="model"
        class="field__input"
        :type="type ?? 'text'"
        :placeholder="placeholder"
        :disabled="disabled"
        :aria-invalid="error ? true : undefined"
        :aria-describedby="error || hint ? `${id}-note` : undefined"
      />
    </div>
    <p
      v-if="error || hint"
      :key="error ? 'error' : 'hint'"
      :id="`${id}-note`"
      class="field__note"
      :class="{ 'field__note--error': error }"
    >
      {{ error || hint }}
    </p>
  </div>
</template>
