<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/ui/AppButton.vue'
import GallerySection from './GallerySection.vue'
import { examples, previewMotion } from './preview-motion'

const { t } = useI18n()
const shown = ref(false)
const group = ref<HTMLElement>()

function toggle() {
  if (group.value) previewMotion(group.value, !shown.value)
  shown.value = !shown.value
}
</script>

<template>
  <GallerySection :title="t('gallery.motionComparison.title')">
    <p class="gallery-note">{{ t('gallery.motionComparison.hint') }}</p>
    <div class="gallery-row">
      <AppButton variant="primary" :aria-pressed="shown" @click="toggle">
        {{ t('gallery.motionComparison.toggle') }}
      </AppButton>
      <span>{{ shown ? t('gallery.motionComparison.shown') : t('gallery.motionComparison.hidden') }}</span>
    </div>
    <div ref="group" class="gallery-grid">
      <div v-for="mode in examples" :key="mode">
        {{ t(`gallery.motionComparison.${mode}`) }}
        <div class="track" aria-hidden="true">
          <div :data-preview="mode" />
        </div>
      </div>
    </div>
  </GallerySection>
</template>

<style scoped>
.track {
  margin-top: 8px;
  overflow: hidden;
  border-radius: 12px;
  background: hsl(var(--line));
}

.track > div {
  height: 12px;
  border-radius: inherit;
  background: hsl(var(--accent));
  opacity: 0;
  transform-origin: left;
}
</style>
