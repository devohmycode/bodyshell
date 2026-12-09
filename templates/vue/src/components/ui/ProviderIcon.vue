<script setup lang="ts">
// The mark of a model provider or of a coding tool: OpenAI, Claude, Gemini, Cursor… beside a
// model's name, a usage bar or a menu entry. In the text's colour or, with `colored`, the
// provider's; an unknown one shows its initial.
// After the Logos of assistant-ui (MIT); the marks are the paths of Lobe Icons (MIT).
import { computed } from 'vue'
import { findProvider } from './shared/providers'

const props = withDefaults(
  defineProps<{
    /** The provider's id in `shared/providers.ts`: "openai", "claudecode", "cursor"… */
    provider: string
    /** Side of the icon, in pixels. */
    size?: number
    /** Draws the mark in the provider's colour instead of the text's. */
    colored?: boolean
    /** Says the provider's name; without it, the icon is for the eye only. */
    label?: string
  }>(),
  {
    size: 16,
  },
)

const known = computed(() => findProvider(props.provider))
const color = computed(() => (props.colored ? (known.value?.color ?? undefined) : undefined))
</script>

<template>
  <svg
    v-if="known"
    class="provider-icon"
    :data-provider="provider"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="currentColor"
    fill-rule="evenodd"
    :style="{ color }"
    :role="label ? 'img' : undefined"
    :aria-label="label"
    :aria-hidden="label ? undefined : true"
  >
    <path v-for="path in known.paths" :key="path" :d="path" />
  </svg>
  <!-- A provider the list does not know: its initial in a small tile. -->
  <span
    v-else
    class="provider-icon provider-icon--unknown"
    data-provider="unknown"
    :style="{ width: `${size}px`, height: `${size}px`, fontSize: `${size * 0.6}px` }"
    :role="label ? 'img' : undefined"
    :aria-label="label"
    :aria-hidden="label ? undefined : true"
  >
    {{ provider.trim().charAt(0) }}
  </span>
</template>

<style scoped>
.provider-icon {
  flex: 0 0 auto;
}

.provider-icon--unknown {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 28%;
  background: hsl(var(--fg) / 12%);
  color: hsl(var(--fg) / 85%);
  font-weight: 600;
  line-height: 1;
  text-transform: uppercase;
  user-select: none;
}
</style>
