<script setup lang="ts">
// What a list, a search or a page says while it has nothing to show: an icon, a title, a line and
// what to do next.
// After the catalogue of SIGMA-UI (MIT).
import type { Component } from 'vue'

defineProps<{
  title: string
  description?: string
  icon?: Component
}>()
</script>

<template>
  <div class="empty">
    <div v-if="icon" class="empty__media">
      <component :is="icon" :size="22" aria-hidden="true" />
    </div>
    <p class="empty__title">{{ title }}</p>
    <p v-if="description" class="empty__description">{{ description }}</p>
    <div v-if="$slots.default" class="empty__actions">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 28px 20px;
  border: 1px dashed hsl(var(--line));
  border-radius: var(--radius-lg);
  gap: 6px;
  text-align: center;
  text-wrap: balance;
}

.empty__media {
  display: grid;
  width: 42px;
  height: 42px;
  margin-bottom: 6px;
  border-radius: var(--radius);
  background: hsl(var(--fg) / 8%);
  color: hsl(var(--icon));
  place-items: center;
}

.empty__title {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
}

.empty__description {
  max-width: 44ch;
  margin: 0;
  color: hsl(var(--muted));
  font-size: 0.86rem;
  line-height: 1.5;
}

.empty__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  margin-top: 10px;
  gap: 8px;
}
</style>
