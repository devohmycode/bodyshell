<script setup lang="ts">
import { Image, Settings, SlidersHorizontal } from '@lucide/vue'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { builtinMediaUrl } from '@/appearance/catalog'
import { useAppearanceStore } from '@/stores/appearance'
import { useIdle } from '@/composables/useIdle'
import MediaSurface from './MediaSurface.vue'

const { t, n } = useI18n()
const store = useAppearanceStore()
const { idle, hidden } = useIdle()

const bannerSrc = computed(() => (
  store.state.bannerMedia.source === 'custom' && store.state.bannerMedia.url
    ? store.state.bannerMedia.url
    : builtinMediaUrl(store.state.bannerMedia.id)
))

const pauseBanner = computed(() => (
  store.state.pauseBannerVideo && (idle.value || hidden.value)
))

const used = 62
</script>

<template>
  <main class="home">
    <section v-if="store.state.showBanner" class="banner">
      <MediaSurface
        :src="bannerSrc"
        :kind="store.state.bannerMedia.kind"
        :paused="pauseBanner"
      />
      <div class="banner__fade banner__fade--top" />
      <div class="banner__fade banner__fade--bottom" />
      <div class="banner__tools">
        <h1>{{ t('pages.home') }}</h1>
        <button class="icon-button" type="button" :aria-label="t('home.changeBanner')" @click="store.openMediaDialog('banner')">
          <Image :size="16" />
        </button>
      </div>
    </section>

    <section class="home__content">
      <header>
        <h1 v-if="!store.state.showBanner">{{ t('pages.home') }}</h1>
        <RouterLink class="outline-button" :to="{ name: 'settings', params: { section: 'appearance' } }">
          <SlidersHorizontal :size="15" /> {{ t('home.adjustAppearance') }}
        </RouterLink>
      </header>

      <div class="home__grid">
        <article class="sample">
          <Settings :size="18" />
          <div>
            <strong>Bodyshell</strong>
            <p>{{ t('home.sample') }}</p>
          </div>
        </article>
        <article v-if="store.state.showDriveMeter" class="sample sample--drive">
          <div>
            <strong>{{ t('home.localDisk') }}</strong>
            <p>{{ t('home.used', { percent: n(used / 100, 'percent') }) }}</p>
          </div>
          <div
            class="meter"
            :class="`meter--${store.state.driveStyle}`"
            :style="{ '--used': `${used}%` }"
          />
        </article>
      </div>
    </section>
  </main>
</template>

<style scoped>
.home {
  height: 100%;
  overflow: auto;
}

.banner {
  position: relative;
  height: min(46vh, 420px);
  min-height: 240px;
}

.banner :deep(img),
.banner :deep(video) {
  filter: contrast(calc(100% * 100 / var(--style-contrast, 100)))
    brightness(calc(100% * 100 / var(--style-brightness, 100)));
}

.banner__fade {
  position: absolute;
  right: 0;
  left: 0;
  height: 90px;
  pointer-events: none;
}

.banner__fade--top {
  top: 0;
  background: linear-gradient(to bottom, hsl(var(--bg)), transparent);
}

.banner__fade--bottom {
  bottom: 0;
  height: 120px;
  background: linear-gradient(to top, hsl(var(--bg)), transparent);
}

.banner__tools,
.home__content {
  width: min(1120px, calc(100% - 48px));
  margin: 0 auto;
}

/* Sits on the banner's lower edge, on the same column as the content below. */
.banner__tools {
  position: absolute;
  right: 0;
  bottom: 18px;
  left: 0;
  display: flex;
  align-items: center;
  gap: 8px;
}

h1 {
  margin: 0;
  font-size: 1.6rem;
}

.home__content {
  padding: 28px 0 40px;
}

header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 18px;
}

header a {
  text-decoration: none;
}

.home__grid {
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
}

.sample {
  display: flex;
  align-items: center;
  padding: 16px;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius);
  background: hsl(var(--panel) / var(--panel-alpha));
  gap: 12px;
}

.sample p {
  margin: 4px 0 0;
  color: hsl(var(--muted));
  font-size: 0.84rem;
}

.sample--drive {
  justify-content: space-between;
}

.meter--linearVertical {
  width: 7px;
  height: 54px;
  border-radius: 99px;
  background: linear-gradient(to top, hsl(var(--accent)) var(--used), hsl(var(--line)) var(--used));
}

.meter--linearHorizontal {
  width: 92px;
  height: 7px;
  border-radius: 99px;
  background: linear-gradient(to right, hsl(var(--accent)) var(--used), hsl(var(--line)) var(--used));
}

.meter--circular {
  width: 42px;
  height: 42px;
  border-radius: 50%;
  background: conic-gradient(hsl(var(--accent)) var(--used), hsl(var(--line)) 0);
  mask: radial-gradient(circle, transparent 58%, black 60%);
}
</style>
