<script setup lang="ts">
// A framed group on the theme's surface: a title, with an icon and a line under it if wished, then
// the content, and the actions at its foot (slot `actions`). The slot `aside` sets a badge or a
// button beside the title.
import type { Component } from 'vue'

withDefaults(
  defineProps<{
    title?: string
    description?: string
    icon?: Component
    /** The level of the title's heading. */
    level?: 2 | 3 | 4 | 5 | 6
  }>(),
  {
    level: 3,
  },
)
</script>

<template>
  <section class="app-card">
    <header v-if="title || $slots.aside" class="app-card__header">
      <component :is="icon" v-if="icon" class="app-card__icon" :size="20" aria-hidden="true" />
      <div class="app-card__heading">
        <component :is="`h${level}`" v-if="title" class="app-card__title">{{ title }}</component>
        <p v-if="description" class="app-card__description">{{ description }}</p>
      </div>
      <div v-if="$slots.aside" class="app-card__aside">
        <slot name="aside" />
      </div>
    </header>
    <div v-if="$slots.default" class="app-card__body">
      <slot />
    </div>
    <footer v-if="$slots.actions" class="app-card__actions">
      <slot name="actions" />
    </footer>
  </section>
</template>

<style scoped>
.app-card {
  display: flex;
  min-width: 0;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius);
  background: hsl(var(--panel) / var(--panel-alpha));
  color: hsl(var(--fg));
}

.app-card__header {
  display: flex;
  align-items: flex-start;
  padding: 14px 16px 0;
  gap: 12px;
}

.app-card__header:last-child {
  padding-bottom: 14px;
}

.app-card__icon {
  flex: 0 0 auto;
  margin-top: 1px;
  color: hsl(var(--icon));
}

.app-card__heading {
  display: flex;
  min-width: 0;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 3px;
}

.app-card__title {
  margin: 0;
  font-size: 0.98rem;
  font-weight: 600;
}

.app-card__description {
  margin: 0;
  color: hsl(var(--muted));
  font-size: 0.84rem;
}

.app-card__aside {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 8px;
}

.app-card__body {
  padding: 12px 16px 14px;
  font-size: 0.9rem;
  line-height: 1.55;
}

.app-card__header + .app-card__body {
  padding-top: 10px;
}

.app-card__header + .app-card__actions {
  margin-top: 14px;
}

.app-card__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  padding: 10px 16px;
  border-top: 1px solid hsl(var(--line));
  background: hsl(var(--nested));
  gap: 8px;
}
</style>
