<script setup lang="ts">
import { computed, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import AppearancePanel from '@/components/AppearancePanel.vue'
import LanguageSettings from '@/components/LanguageSettings.vue'
import { useAppearanceStore } from '@/stores/appearance'

const { t } = useI18n()
const store = useAppearanceStore()
const route = useRoute()
const router = useRouter()

// Replace these with the sections of your app; `general` holds the language and `appearance` the look.
const sections = ['general', 'appearance', 'shortcuts', 'about'] as const
type SectionId = (typeof sections)[number]

const current = computed<SectionId>(() => sections.find((section) => section === store.state.section) ?? 'appearance')

// The URL names the section; without one, the last section opened comes back.
watch(
  () => route.params.section,
  (section) => {
    if (typeof section === 'string' && sections.some((item) => item === section)) {
      store.setSection(section)
    } else {
      void router.replace({ name: 'settings', params: { section: current.value } })
    }
  },
  { immediate: true },
)
</script>

<template>
  <div class="shell">
    <h1 class="shell__title">{{ t('pages.settings') }}</h1>
    <div class="brand">
      <span class="brand__mark">B</span>
      <p class="brand__text">
        {{ t('settings.intro') }}
      </p>
    </div>
    <hr class="shell__rule" />
    <div class="workspace">
      <nav class="side-nav" :aria-label="t('settings.categories')">
        <RouterLink
          v-for="section in sections"
          :key="section"
          :to="{ name: 'settings', params: { section } }"
          :aria-current="current === section ? 'page' : undefined"
        >
          {{ t(`settings.sections.${section}`) }}
        </RouterLink>
      </nav>
      <main class="panel">
        <h2 class="panel__heading">{{ t(`settings.sections.${current}`) }}</h2>
        <LanguageSettings v-if="current === 'general'" />
        <AppearancePanel v-else-if="current === 'appearance'" />
        <section v-else class="card">
          <div class="card__main">
            <p class="brand__text">
              {{ t('settings.example') }}
            </p>
          </div>
        </section>
      </main>
    </div>
  </div>
</template>
