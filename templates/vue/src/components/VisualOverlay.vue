<script setup lang="ts">
import { computed } from 'vue'
import { builtinMediaUrl, noiseTextureUrl } from '@/appearance/catalog'
import type { OverlaySettings } from '@/appearance/types'
import MediaSurface from './MediaSurface.vue'

const props = defineProps<{
  overlay: OverlaySettings
  paused: boolean
}>()

const src = computed(() => (
  props.overlay.media.source === 'custom' && props.overlay.media.url
    ? props.overlay.media.url
    : builtinMediaUrl(props.overlay.media.id)
))

const blendsWithUi = computed(() => (
  props.overlay.blend !== 'normal' && props.overlay.blendTarget === 'ui'
))

const blendsWithFill = computed(() => (
  props.overlay.blend !== 'normal' && props.overlay.blendTarget === 'fill'
))

const filterStyle = computed(() => ({
  filter: `blur(${props.overlay.blur}px) contrast(${props.overlay.contrast}%) brightness(${props.overlay.brightness}%) contrast(calc(100% * 100 / var(--style-contrast, 100))) brightness(calc(100% * 100 / var(--style-brightness, 100)))`,
}))
</script>

<template>
  <div
    class="overlay"
    :style="{ mixBlendMode: blendsWithUi ? overlay.blend : undefined }"
  >
    <div class="overlay__group" :style="{ opacity: overlay.opacity / 100 }">
      <div
        v-if="blendsWithFill"
        class="overlay__tint"
        :style="{ background: overlay.tint }"
      />
      <div
        class="overlay__media"
        :style="{ mixBlendMode: blendsWithFill ? overlay.blend : undefined }"
      >
        <MediaSurface
          :src="src"
          :kind="overlay.media.kind"
          :paused="paused"
          :style="filterStyle"
        />
      </div>
    </div>
    <div
      v-if="overlay.noise > 0"
      class="overlay__noise"
      :style="{
        backgroundImage: `url(${noiseTextureUrl()})`,
        backgroundSize: `${256 * overlay.noiseScale}px`,
        opacity: overlay.noise / 100,
      }"
    />
  </div>
</template>

<style scoped>
.overlay {
  position: absolute;
  z-index: 5;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}

.overlay__group,
.overlay__tint,
.overlay__media,
.overlay__noise {
  position: absolute;
  inset: 0;
}

.overlay__group {
  isolation: isolate;
}

.overlay__media :deep(img),
.overlay__media :deep(video) {
  transform: scale(1.12);
}

.overlay__noise {
  background-repeat: repeat;
  mix-blend-mode: overlay;
}
</style>
