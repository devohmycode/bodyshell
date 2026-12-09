<script setup lang="ts">
// A card for a setting: an icon and a title, actions at the right, and under them the content, set
// in a nested panel.
import type { Component } from 'vue'

withDefaults(
  defineProps<{
    title: string
    icon: Component
    nested?: boolean
  }>(),
  {
    nested: true,
  },
)
</script>

<template>
  <section class="card">
    <div class="card__main">
      <div class="card__heading">
        <component :is="icon" :size="22" />
        <h3 class="card__title">{{ title }}</h3>
      </div>
      <div v-if="$slots.actions" class="card__actions">
        <slot name="actions" />
      </div>
    </div>
    <div v-if="nested && $slots.default" class="card__nested">
      <slot />
    </div>
  </section>
</template>
