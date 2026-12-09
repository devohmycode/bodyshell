<script setup lang="ts">
import { Activity, Settings, Users } from '@lucide/vue'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppAccordion from '@/components/ui/AppAccordion.vue'
import AppBreadcrumb from '@/components/ui/AppBreadcrumb.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppCollapsible from '@/components/ui/AppCollapsible.vue'
import AppPagination from '@/components/ui/AppPagination.vue'
import AppStepper from '@/components/ui/AppStepper.vue'
import AppTabs from '@/components/ui/AppTabs.vue'
import { useToasts } from '@/composables/useToasts'
import GallerySection from './GallerySection.vue'

const { t } = useI18n()
const { notify } = useToasts()

const tab = ref('activity')
const view = ref('day')
const page = ref(3)
const openEntry = ref<string | string[] | undefined>('install')
const detailsOpen = ref(false)
const step = ref(2)

const tabs = computed(() => [
  { value: 'activity', label: t('gallery.navigation.tabs.items.activity'), icon: Activity },
  { value: 'members', label: t('gallery.navigation.tabs.items.members'), icon: Users },
  { value: 'settings', label: t('gallery.navigation.tabs.items.settings'), icon: Settings },
  { value: 'billing', label: t('gallery.navigation.tabs.items.billing'), disabled: true },
])
const views = computed(() => [
  { value: 'day', label: t('gallery.navigation.tabs.views.day') },
  { value: 'week', label: t('gallery.navigation.tabs.views.week') },
  { value: 'month', label: t('gallery.navigation.tabs.views.month') },
])
const crumbs = computed(() => [
  { label: t('gallery.navigation.breadcrumb.crumbs.home'), to: { name: 'home' } },
  { label: t('gallery.navigation.breadcrumb.crumbs.documents') },
  { label: t('gallery.navigation.breadcrumb.crumbs.projects') },
  { label: t('gallery.navigation.breadcrumb.crumbs.project') },
  { label: t('gallery.navigation.breadcrumb.crumbs.mockups') },
])
const questions = computed(() => [
  { value: 'install', title: t('gallery.navigation.accordion.questions.install') },
  { value: 'theme', title: t('gallery.navigation.accordion.questions.theme') },
  { value: 'desktop', title: t('gallery.navigation.accordion.questions.desktop') },
])
const STEPS = ['account', 'workspace', 'invitations'] as const
const steps = computed(() =>
  STEPS.map((id) => ({
    title: t(`gallery.navigation.steps.items.${id}.title`),
    description: t(`gallery.navigation.steps.items.${id}.description`),
  })),
)

function chosen(index: number) {
  notify(t('gallery.navigation.breadcrumb.chosen', { level: crumbs.value[index]?.label ?? '' }))
}
</script>

<template>
  <div class="stack">
    <GallerySection :title="t('gallery.navigation.sections.tabs')" files="AppTabs">
      <!-- @bodyshell-example tabs -->
      <AppTabs v-model="tab" :tabs="tabs" :label="t('gallery.navigation.tabs.label')">
        <template #activity>
          <p class="gallery-note">{{ t('gallery.navigation.tabs.panels.activity') }}</p>
        </template>
        <template #members>
          <p class="gallery-note">{{ t('gallery.navigation.tabs.panels.members') }}</p>
        </template>
        <template #settings>
          <p class="gallery-note">{{ t('gallery.navigation.tabs.panels.settings') }}</p>
        </template>
      </AppTabs>
      <!-- @bodyshell-example-end -->
      <AppTabs v-model="view" :tabs="views" :label="t('gallery.navigation.tabs.period')" variant="pill">
        <template #day>
          <p class="gallery-note">{{ t('gallery.navigation.tabs.viewPanels.day') }}</p>
        </template>
        <template #week>
          <p class="gallery-note">{{ t('gallery.navigation.tabs.viewPanels.week') }}</p>
        </template>
        <template #month>
          <p class="gallery-note">{{ t('gallery.navigation.tabs.viewPanels.month') }}</p>
        </template>
      </AppTabs>
    </GallerySection>

    <GallerySection :title="t('gallery.navigation.sections.breadcrumb')" files="AppBreadcrumb">
      <!-- @bodyshell-example breadcrumb -->
      <AppBreadcrumb :items="crumbs" @select="chosen" />
      <AppBreadcrumb :items="crumbs" :max="3" :label="t('gallery.navigation.breadcrumb.collapsed')" @select="chosen" />
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection :title="t('gallery.navigation.sections.pagination')" files="AppPagination">
      <!-- @bodyshell-example pagination -->
      <AppPagination v-model:page="page" :total="240" :page-size="10" />
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">
        {{
          t('gallery.navigation.pagination.summary', { page, pages: 24, first: (page - 1) * 10 + 1, last: page * 10 })
        }}
      </p>
    </GallerySection>

    <GallerySection :title="t('gallery.navigation.sections.accordion')" files="AppAccordion · AppCollapsible">
      <!-- @bodyshell-example accordion -->
      <AppAccordion v-model="openEntry" :items="questions">
        <template #install>
          <i18n-t scope="global" keypath="gallery.navigation.accordion.answers.install" tag="span">
            <template #install>
              <code>npm install</code>
            </template>
            <template #dev>
              <code>npm run dev</code>
            </template>
          </i18n-t>
        </template>
        <template #theme>
          <i18n-t scope="global" keypath="gallery.navigation.accordion.answers.theme" tag="span">
            <template #token>
              <code>--accent</code>
            </template>
            <template #file>
              <code>src/styles/theme.css</code>
            </template>
            <template #light>
              <code>:root</code>
            </template>
            <template #dark>
              <code>:root.dark</code>
            </template>
          </i18n-t>
        </template>
        <template #desktop>
          <i18n-t scope="global" keypath="gallery.navigation.accordion.answers.desktop" tag="span">
            <template #folder>
              <code>src-tauri</code>
            </template>
          </i18n-t>
        </template>
      </AppAccordion>
      <!-- @bodyshell-example-end -->
      <!-- @bodyshell-example collapsible -->
      <AppCollapsible v-model:open="detailsOpen" :title="t('gallery.navigation.accordion.collapsible')">
        {{ t('gallery.navigation.accordion.details') }}
      </AppCollapsible>
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection :title="t('gallery.navigation.sections.steps')" files="AppStepper">
      <!-- @bodyshell-example stepper -->
      <AppStepper v-model="step" :steps="steps" :label="t('gallery.navigation.steps.label')" />
      <!-- @bodyshell-example-end -->
      <div class="gallery-row">
        <AppButton size="sm" :disabled="step <= 1" @click="step--">{{
          t('gallery.navigation.steps.previous')
        }}</AppButton>
        <AppButton size="sm" variant="primary" :disabled="step >= steps.length" @click="step++">
          {{ t('gallery.navigation.steps.next') }}
        </AppButton>
        <p class="gallery-note">{{ t('gallery.navigation.steps.current', { step, total: steps.length }) }}</p>
      </div>
    </GallerySection>
  </div>
</template>

<style scoped>
code {
  font-family: var(--font-mono);
  font-size: 0.86em;
}
</style>
