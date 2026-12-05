<script setup lang="ts">
import { TooltipProvider } from 'reka-ui'
import { computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useAppearanceStore } from '@/stores/appearance'
import { useIdle } from '@/composables/useIdle'
import BackgroundDialog from '@/components/BackgroundDialog.vue'
import ToastHost from '@/components/ui/ToastHost.vue'
import VisualOverlay from '@/components/VisualOverlay.vue'
import AppShell from '@/layouts/AppShell.vue'

const store = useAppearanceStore()
const route = useRoute()
const { idle, hidden } = useIdle()

// The page on screen decides which overlay settings apply when pages have their own.
watch(() => route.meta.page, (page) => {
  if (page) store.setPage(page)
}, { immediate: true })

const pauseOverlay = computed(() => (
  store.state.pauseOverlayVideo && (idle.value || hidden.value)
))

const stageStyle = computed(() => ({
  '--style-brightness': store.state.filters.brightness,
  '--style-contrast': store.state.filters.contrast,
}))
</script>

<template>
  <TooltipProvider :delay-duration="400">
    <div class="app-stage" :style="stageStyle">
      <AppShell />
      <VisualOverlay
        v-if="store.state.effectsEnabled"
        :overlay="store.activeOverlay"
        :paused="pauseOverlay"
      />
    </div>
    <BackgroundDialog />
    <!-- @bodyshell-example toast-host -->
    <!-- Once per app; useToasts().notify('Saved', 'success') shows a notice. -->
    <ToastHost />
    <!-- @bodyshell-example-end -->
  </TooltipProvider>
</template>
