<script setup lang="ts">
// A named group of usage bars: a heading with a coloured dot, a mark and a control at the end, over
// the bars themselves, which take the group's colour (`color`).
// After the Quota banner and Cost meter of assistant-ui (MIT), redrawn for a usage panel.
defineProps<{
  name: string
  /** The colour of the dot and of every bar of the group. */
  color?: string
}>()
</script>

<template>
  <section class="usage-group" :style="color ? { '--usage-color': color } : undefined">
    <header class="usage-group__head">
      <span class="usage-group__dot" aria-hidden="true" />
      <!-- The provider's mark: a ProviderIcon, any icon. -->
      <span v-if="$slots.icon" class="usage-group__icon"><slot name="icon" /></span>
      <h3 class="usage-group__name">{{ name }}</h3>
      <!-- A control at the end of the heading: a handle, a menu. -->
      <slot name="action" />
    </header>
    <div class="usage-group__body">
      <slot />
    </div>
  </section>
</template>

<style scoped>
.usage-group,
.usage-group__body {
  display: grid;
  gap: 8px;
  grid-template-columns: minmax(0, 1fr);
}

.usage-group__head {
  display: flex;
  min-height: 24px;
  align-items: center;
  gap: 8px;
}

.usage-group__dot {
  width: 8px;
  height: 8px;
  flex: 0 0 auto;
  border-radius: 3px;
  background: var(--usage-color, hsl(var(--accent)));
}

.usage-group__icon {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
}

.usage-group__name {
  overflow: hidden;
  min-width: 0;
  flex: 1;
  margin: 0;
  font-size: 0.88rem;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
