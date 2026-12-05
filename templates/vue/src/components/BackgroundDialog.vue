<script setup lang="ts">
import { ImagePlus } from '@lucide/vue'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { BUILTIN_MEDIA, builtinMediaUrl } from '@/appearance/catalog'
import type { MediaRef } from '@/appearance/types'
import { useAppearanceStore } from '@/stores/appearance'
import AppDialog from './ui/AppDialog.vue'

const { t } = useI18n()
const store = useAppearanceStore()

const open = computed({
  get: () => store.mediaDialog !== null,
  set: (value) => { if (!value) store.closeMediaDialog() },
})

const thumbs = computed(() => BUILTIN_MEDIA.map(item => ({
  ...item,
  url: builtinMediaUrl(item.id, 320, 180),
})))

function chooseBuiltin(item: (typeof thumbs.value)[number]) {
  const media: MediaRef = {
    source: 'builtin',
    id: item.id,
    name: item.name,
    kind: item.kind,
  }
  store.applyMedia(media)
}

function onFile(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (file) void store.importFile(file)
}
</script>

<template>
  <AppDialog
    v-model:open="open"
    :title="t('media.manager')"
    :description="store.mediaDialog === 'banner' ? t('media.feedsBanner') : t('media.feedsOverlay')"
    width="640px"
  >
    <div class="media__grid">
      <button
        v-for="item in thumbs"
        :key="item.id"
        type="button"
        class="media__thumb"
        @click="chooseBuiltin(item)"
      >
        <img :src="item.url" alt="">
        <span>{{ t(`media.names.${item.id}`) }}</span>
      </button>
    </div>
    <label class="outline-button media__import">
      <ImagePlus :size="16" />
      {{ t('media.import') }}
      <input type="file" accept="image/*,video/*" @change="onFile">
    </label>
    <p v-if="store.mediaError" class="media__error">{{ t(store.mediaError) }}</p>
  </AppDialog>
</template>

<style scoped>
.media__grid {
  display: grid;
  gap: 10px;
  grid-template-columns: repeat(auto-fill, minmax(132px, 1fr));
}

.media__thumb {
  overflow: hidden;
  padding: 0;
  border: 1px solid hsl(var(--line));
  border-radius: 8px;
  background: transparent;
  text-align: left;
}

.media__thumb img {
  display: block;
  width: 100%;
  height: 78px;
  object-fit: cover;
}

.media__thumb span {
  display: block;
  padding: 7px 8px;
  font-size: 0.8rem;
}

.media__import {
  width: fit-content;
  margin-top: 16px;
}

.media__import:focus-within {
  outline: 2px solid hsl(var(--accent) / 70%);
  outline-offset: 2px;
}

.media__import input {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}

.media__error {
  margin: 10px 0 0;
  color: hsl(var(--danger));
  font-size: 0.86rem;
}
</style>
