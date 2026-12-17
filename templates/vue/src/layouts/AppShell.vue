<script setup lang="ts">
import { ref, watch } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import { revealPage } from '@/motion'
import NavRail from './NavRail.vue'
import WindowBar from './WindowBar.vue'

const route = useRoute()
const content = ref<HTMLElement | null>(null)
watch(
  () => (route.matched.length ? route.path : undefined),
  (_, previous) => {
    if (previous) revealPage(content.value)
  },
  { flush: 'post' },
)
</script>

<template>
  <div class="app-shell">
    <WindowBar />
    <div class="app-shell__body">
      <NavRail />
      <div ref="content" class="app-shell__content" data-page-content tabindex="-1">
        <RouterView />
      </div>
    </div>
  </div>
</template>

<style scoped>
.app-shell {
  display: flex;
  height: 100%;
  flex-direction: column;
}

.app-shell__body {
  display: flex;
  min-height: 0;
  flex: 1;
}

.app-shell__content {
  min-width: 0;
  flex: 1;
}
</style>
