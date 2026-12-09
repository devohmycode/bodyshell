<script setup lang="ts">
withDefaults(
  defineProps<{
    title: string
    /** The components shown, as their file names. */
    files?: string
    layout?: 'stack' | 'row' | 'grid'
  }>(),
  {
    layout: 'stack',
  },
)
</script>

<template>
  <section class="card">
    <div class="card__main">
      <h2 class="card__title">{{ title }}</h2>
      <span v-if="files" class="gallery-note gallery-name">{{ files }}</span>
    </div>
    <div class="card__nested section__body" :class="`gallery-${layout}`">
      <slot />
    </div>
  </section>
</template>

<style scoped>
.section__body {
  padding-top: 16px;
}
</style>
