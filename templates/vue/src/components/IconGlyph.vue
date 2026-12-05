<script setup lang="ts">
import type { IconTheme } from '@/appearance/types'

defineProps<{
  kind: 'folder' | 'file'
  theme: IconTheme
}>()
</script>

<template>
  <svg class="glyph" viewBox="0 0 24 24" aria-hidden="true">
    <path
      v-if="kind === 'folder'"
      d="M3 7.5A2.5 2.5 0 0 1 5.5 5H10l2 2h6.5A2.5 2.5 0 0 1 21 9.5v8A2.5 2.5 0 0 1 18.5 20h-13A2.5 2.5 0 0 1 3 17.5z"
      :fill="theme === 'filled' ? 'currentColor' : 'none'"
      stroke="currentColor"
      stroke-width="1.7"
      stroke-linejoin="round"
    />
    <path
      v-else
      d="M7 3.5h6.2L19 9.2V20.5H7z"
      :fill="theme === 'outline' ? 'none' : 'currentColor'"
      stroke="currentColor"
      stroke-width="1.7"
      stroke-linejoin="round"
    />
  </svg>
</template>

<style scoped>
.glyph {
  width: 18px;
  height: 18px;
  color: hsl(var(--icon));
}
</style>
