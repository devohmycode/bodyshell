<script setup lang="ts">
import { Activity, Settings, Users } from '@lucide/vue'
import { ref } from 'vue'
import AppAccordion from '@/components/ui/AppAccordion.vue'
import AppBreadcrumb from '@/components/ui/AppBreadcrumb.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppCollapsible from '@/components/ui/AppCollapsible.vue'
import AppPagination from '@/components/ui/AppPagination.vue'
import AppStepper from '@/components/ui/AppStepper.vue'
import AppTabs from '@/components/ui/AppTabs.vue'
import { useToasts } from '@/composables/useToasts'
import GallerySection from './GallerySection.vue'

const { notify } = useToasts()

const tab = ref('activity')
const view = ref('day')
const page = ref(3)
const openEntry = ref<string | string[] | undefined>('install')
const detailsOpen = ref(false)
const step = ref(2)

const tabs = [
  { value: 'activity', label: 'Activity', icon: Activity },
  { value: 'members', label: 'Members', icon: Users },
  { value: 'settings', label: 'Settings', icon: Settings },
  { value: 'billing', label: 'Billing', disabled: true },
]
const views = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
]
const crumbs = [
  { label: 'Home', to: { name: 'home' } },
  { label: 'Documents' },
  { label: 'Projects' },
  { label: 'Bodyshell' },
  { label: 'Mockups' },
]
const questions = [
  { value: 'install', title: 'How do I install the template?' },
  { value: 'theme', title: 'How do I change the accent colour?' },
  { value: 'desktop', title: 'Is Tauri needed to use it?' },
]
const steps = [
  { title: 'Account', description: 'Name and address' },
  { title: 'Workspace', description: 'Name and plan' },
  { title: 'Invitations', description: 'Add the team' },
]
</script>

<template>
  <div class="stack">
    <GallerySection title="Tabs" files="AppTabs">
      <!-- @bodyshell-example tabs -->
      <AppTabs v-model="tab" :tabs="tabs" label="Project sections">
        <template #activity>
          <p class="gallery-note">Three changes this week. The arrow keys move from tab to tab.</p>
        </template>
        <template #members>
          <p class="gallery-note">Five members, two of them guests.</p>
        </template>
        <template #settings>
          <p class="gallery-note">The project settings.</p>
        </template>
      </AppTabs>
      <!-- @bodyshell-example-end -->
      <AppTabs v-model="view" :tabs="views" label="Period" variant="pill">
        <template #day>
          <p class="gallery-note">The “pill” variant: the day view.</p>
        </template>
        <template #week>
          <p class="gallery-note">The “pill” variant: the week view.</p>
        </template>
        <template #month>
          <p class="gallery-note">The “pill” variant: the month view.</p>
        </template>
      </AppTabs>
    </GallerySection>

    <GallerySection title="Breadcrumb" files="AppBreadcrumb">
      <!-- @bodyshell-example breadcrumb -->
      <AppBreadcrumb :items="crumbs" @select="notify(`Level chosen: ${crumbs[$event]?.label}`)" />
      <AppBreadcrumb
        :items="crumbs"
        :max="3"
        label="Collapsed breadcrumb"
        @select="notify(`Level chosen: ${crumbs[$event]?.label}`)"
      />
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection title="Pagination" files="AppPagination">
      <!-- @bodyshell-example pagination -->
      <AppPagination v-model:page="page" :total="240" :page-size="10" />
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">Page {{ page }} of 24: entries {{ (page - 1) * 10 + 1 }} to {{ page * 10 }}.</p>
    </GallerySection>

    <GallerySection title="Accordion and collapsible" files="AppAccordion · AppCollapsible">
      <!-- @bodyshell-example accordion -->
      <AppAccordion v-model="openEntry" :items="questions">
        <template #install>
          <code>npm install</code>, then <code>npm run dev</code>.
        </template>
        <template #theme>
          By changing <code>--accent</code> in <code>src/styles/theme.css</code>, under
          <code>:root</code> and under <code>:root.dark</code>.
        </template>
        <template #desktop>
          No: without the <code>src-tauri</code> folder, the template stays a web app.
        </template>
      </AppAccordion>
      <!-- @bodyshell-example-end -->
      <!-- @bodyshell-example collapsible -->
      <AppCollapsible v-model:open="detailsOpen" title="Technical details">
        Vue 3.5, Vite, Pinia and Reka UI, with no Tailwind and no preprocessor.
      </AppCollapsible>
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection title="Steps" files="AppStepper">
      <!-- @bodyshell-example stepper -->
      <AppStepper v-model="step" :steps="steps" label="Creating the workspace" />
      <!-- @bodyshell-example-end -->
      <div class="gallery-row">
        <AppButton size="sm" :disabled="step <= 1" @click="step--">Previous</AppButton>
        <AppButton size="sm" variant="primary" :disabled="step >= steps.length" @click="step++">
          Next
        </AppButton>
        <p class="gallery-note">Step {{ step }} of {{ steps.length }}.</p>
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
