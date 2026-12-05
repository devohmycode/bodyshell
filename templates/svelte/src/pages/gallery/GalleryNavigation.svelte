<script lang="ts">
  // The Navigation family of the Components page: tabs, breadcrumbs, pagination, an accordion, a collapsible
  // and steps.
  import { Activity, Settings, Users } from '@lucide/svelte'
  import AppAccordion from '@/components/ui/AppAccordion.svelte'
  import AppBreadcrumb, { type Crumb } from '@/components/ui/AppBreadcrumb.svelte'
  import AppButton from '@/components/ui/AppButton.svelte'
  import AppCollapsible from '@/components/ui/AppCollapsible.svelte'
  import AppPagination from '@/components/ui/AppPagination.svelte'
  import AppStepper from '@/components/ui/AppStepper.svelte'
  import AppTabs, { type TabEntry } from '@/components/ui/AppTabs.svelte'
  import { notify } from '@/lib/toasts.svelte'
  import { href } from '@/router.svelte'
  import GallerySection from './GallerySection.svelte'

  let tab = $state('activity')
  let view = $state('day')
  let page = $state(3)
  let openEntry = $state<string | string[] | undefined>('install')
  let detailsOpen = $state(false)
  let step = $state(2)

  const tabs: TabEntry[] = [
    { value: 'activity', label: 'Activity', icon: Activity },
    { value: 'members', label: 'Members', icon: Users },
    { value: 'settings', label: 'Settings', icon: Settings },
    { value: 'billing', label: 'Billing', disabled: true },
  ]
  const views: TabEntry[] = [
    { value: 'day', label: 'Day' },
    { value: 'week', label: 'Week' },
    { value: 'month', label: 'Month' },
  ]
  const crumbs: Crumb[] = [
    { label: 'Home', href: href('home') },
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

  function chosen(index: number) {
    notify(`Level chosen: ${crumbs[index]?.label}`)
  }
</script>

<div class="stack">
  <GallerySection title="Tabs" files="AppTabs">
    <!-- @bodyshell-example tabs -->
    <AppTabs bind:value={tab} {tabs} label="Project sections">
      {#snippet panel(value)}
        {#if value === 'activity'}
          <p class="gallery-note">Three changes this week. The arrow keys move from tab to tab.</p>
        {:else if value === 'members'}
          <p class="gallery-note">Five members, two of them guests.</p>
        {:else if value === 'settings'}
          <p class="gallery-note">The project settings.</p>
        {/if}
      {/snippet}
    </AppTabs>
    <!-- @bodyshell-example-end -->
    <AppTabs bind:value={view} tabs={views} label="Period" variant="pill">
      {#snippet panel(value)}
        {#if value === 'day'}
          <p class="gallery-note">The “pill” variant: the day view.</p>
        {:else if value === 'week'}
          <p class="gallery-note">The “pill” variant: the week view.</p>
        {:else if value === 'month'}
          <p class="gallery-note">The “pill” variant: the month view.</p>
        {/if}
      {/snippet}
    </AppTabs>
  </GallerySection>

  <GallerySection title="Breadcrumb" files="AppBreadcrumb">
    <!-- @bodyshell-example breadcrumb -->
    <AppBreadcrumb items={crumbs} onselect={chosen} />
    <AppBreadcrumb items={crumbs} max={3} label="Collapsed breadcrumb" onselect={chosen} />
    <!-- @bodyshell-example-end -->
  </GallerySection>

  <GallerySection title="Pagination" files="AppPagination">
    <!-- @bodyshell-example pagination -->
    <AppPagination bind:page total={240} pageSize={10} />
    <!-- @bodyshell-example-end -->
    <p class="gallery-note">Page {page} of 24: entries {(page - 1) * 10 + 1} to {page * 10}.</p>
  </GallerySection>

  <GallerySection title="Accordion and collapsible" files="AppAccordion · AppCollapsible">
    <!-- @bodyshell-example accordion -->
    <AppAccordion bind:value={openEntry} items={questions}>
      {#snippet panel(value)}
        {#if value === 'install'}
          <code>npm install</code>, then <code>npm run dev</code>.
        {:else if value === 'theme'}
          By changing <code>--accent</code> in <code>src/styles/theme.css</code>, under
          <code>:root</code> and under <code>:root.dark</code>.
        {:else if value === 'desktop'}
          No: without the <code>src-tauri</code> folder, the template stays a web app.
        {/if}
      {/snippet}
    </AppAccordion>
    <!-- @bodyshell-example-end -->
    <!-- @bodyshell-example collapsible -->
    <AppCollapsible bind:open={detailsOpen} title="Technical details">
      Svelte 5, Vite and Bits UI, with no Tailwind and no preprocessor.
    </AppCollapsible>
    <!-- @bodyshell-example-end -->
  </GallerySection>

  <GallerySection title="Steps" files="AppStepper">
    <!-- @bodyshell-example stepper -->
    <AppStepper bind:value={step} {steps} label="Creating the workspace" />
    <!-- @bodyshell-example-end -->
    <div class="gallery-row">
      <AppButton size="sm" disabled={step <= 1} onclick={() => step--}>Previous</AppButton>
      <AppButton size="sm" variant="primary" disabled={step >= steps.length} onclick={() => step++}>
        Next
      </AppButton>
      <p class="gallery-note">Step {step} of {steps.length}.</p>
    </div>
  </GallerySection>
</div>

<style>
  code {
    font-family: var(--font-mono);
    font-size: 0.86em;
  }
</style>
