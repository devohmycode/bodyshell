<script setup lang="ts">
import { ref, watch } from 'vue'

const props = defineProps<{
  src: string
  kind: 'image' | 'video'
  paused?: boolean
}>()

const video = ref<HTMLVideoElement | null>(null)

watch([video, () => props.paused, () => props.src, () => props.kind], () => {
  const element = video.value
  if (!element || props.kind !== 'video') return
  if (props.paused) element.pause()
  else void element.play().catch(() => undefined)
})
</script>

<template>
  <img v-if="kind === 'image'" :src="src" alt="">
  <video
    v-else
    ref="video"
    :src="src"
    autoplay
    muted
    loop
    playsinline
  />
</template>

<style scoped>
img,
video {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>
