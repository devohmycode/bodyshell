<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import AppTabs from '@/components/ui/AppTabs.vue'
// @bodyshell:if agents
import GalleryAgents from './gallery/GalleryAgents.vue'
import GalleryAgentsMore from './gallery/GalleryAgentsMore.vue'
import GalleryAgentTools from './gallery/GalleryAgentTools.vue'
// @bodyshell:end
import GalleryControls from './gallery/GalleryControls.vue'
import GalleryDisplay from './gallery/GalleryDisplay.vue'
// @bodyshell:if editor
import GalleryEditor from './gallery/GalleryEditor.vue'
// @bodyshell:end
import GalleryFields from './gallery/GalleryFields.vue'
// @bodyshell:if generate
import GalleryGenerate from './gallery/GalleryGenerate.vue'
// @bodyshell:end
// @bodyshell:if glass
import GalleryGlass from './gallery/GalleryGlass.vue'
// @bodyshell:end
// @bodyshell:if media
import GalleryMedia from './gallery/GalleryMedia.vue'
// @bodyshell:end
import GalleryNavigation from './gallery/GalleryNavigation.vue'
import GalleryOverlays from './gallery/GalleryOverlays.vue'
// @bodyshell:if usage
import GalleryUsage from './gallery/GalleryUsage.vue'
// @bodyshell:end
import MotionComparison from './gallery/MotionComparison.vue'
import './gallery/gallery.css'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()

const FAMILIES = [
  'controls',
  'fields',
  'display',
  'navigation',
  'overlays',
  // @bodyshell:if agents
  'agents',
  // @bodyshell:end
  // @bodyshell:if usage
  'usage',
  // @bodyshell:end
  // @bodyshell:if media
  'media',
  // @bodyshell:end
  // @bodyshell:if generate
  'generate',
  // @bodyshell:end
  // @bodyshell:if glass
  'glass',
  // @bodyshell:end
] as const
const families = computed(() => FAMILIES.map((value) => ({ value, label: t(`gallery.families.${value}`) })))

// The family on screen is in the address, so that a link or a reload comes back to it.
const family = computed({
  get: () => FAMILIES.find((item) => item === route.query.family) ?? 'controls',
  set: (value: string) => {
    void router.replace({ query: { family: value } })
  },
})
</script>

<template>
  <div class="gallery">
    <div class="gallery__inner">
      <h1 class="shell__title">{{ t('pages.components') }}</h1>
      <i18n-t scope="global" keypath="gallery.lead" tag="p" class="gallery__lead">
        <template #folder>
          <code>src/components/ui</code>
        </template>
      </i18n-t>

      <AppTabs v-model="family" :tabs="families" :label="t('gallery.familiesLabel')" variant="pill">
        <template #controls>
          <div class="stack">
            <GalleryControls />
            <MotionComparison />
            <!-- New components above (create-bodyshell new component). -->
          </div>
        </template>
        <template #fields>
          <div class="stack">
            <GalleryFields />
            <!-- @bodyshell:if editor -->
            <GalleryEditor />
            <!-- @bodyshell:end -->
          </div>
        </template>
        <template #display>
          <GalleryDisplay />
        </template>
        <template #navigation>
          <GalleryNavigation />
        </template>
        <template #overlays>
          <GalleryOverlays />
        </template>
        <!-- @bodyshell:if agents -->
        <template #agents>
          <div class="stack">
            <GalleryAgents />
            <GalleryAgentTools />
            <GalleryAgentsMore />
          </div>
        </template>
        <!-- @bodyshell:end -->
        <!-- @bodyshell:if usage -->
        <template #usage>
          <GalleryUsage />
        </template>
        <!-- @bodyshell:end -->
        <!-- @bodyshell:if media -->
        <template #media>
          <GalleryMedia />
        </template>
        <!-- @bodyshell:end -->
        <!-- @bodyshell:if generate -->
        <template #generate>
          <GalleryGenerate />
        </template>
        <!-- @bodyshell:end -->
        <!-- @bodyshell:if glass -->
        <template #glass>
          <GalleryGlass />
        </template>
        <!-- @bodyshell:end -->
      </AppTabs>
    </div>
  </div>
</template>

<style scoped>
.gallery {
  height: 100%;
  overflow: auto;
}

.gallery__inner {
  width: min(920px, calc(100% - 48px));
  margin: 0 auto;
  padding: 28px 0 40px;
}

.gallery__lead {
  margin: 10px 0 20px;
  color: hsl(var(--muted));
  font-size: 0.9rem;
}

.gallery__lead code {
  font-family: var(--font-mono);
  font-size: 0.84em;
}
</style>
