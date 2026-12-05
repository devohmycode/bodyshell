<script setup lang="ts">
import { RouterView } from 'vue-router'
import NavRail from './NavRail.vue'
import WindowBar from './WindowBar.vue'
</script>

<template>
  <div class="app-shell">
    <WindowBar />
    <div class="app-shell__body">
      <NavRail />
      <div class="app-shell__content">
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
