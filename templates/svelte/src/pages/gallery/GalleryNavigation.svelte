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
  import { type MessageKey, t } from '@/i18n/index.svelte'
  import { notify } from '@/lib/toasts.svelte'
  import { href } from '@/router.svelte'
  import GallerySection from './GallerySection.svelte'

  let tab = $state('activity')
  let view = $state('day')
  let page = $state(3)
  let openEntry = $state<string | string[] | undefined>('install')
  let detailsOpen = $state(false)
  let step = $state(2)

  const tabs: TabEntry[] = $derived([
    { value: 'activity', label: t('gallery.navigation.tabs.items.activity'), icon: Activity },
    { value: 'members', label: t('gallery.navigation.tabs.items.members'), icon: Users },
    { value: 'settings', label: t('gallery.navigation.tabs.items.settings'), icon: Settings },
    { value: 'billing', label: t('gallery.navigation.tabs.items.billing'), disabled: true },
  ])
  const VIEWS = ['day', 'week', 'month'] as const
  const views: TabEntry[] = $derived(
    VIEWS.map((value) => ({ value, label: t(`gallery.navigation.tabs.views.${value}`) })),
  )
  const crumbs: Crumb[] = $derived([
    { label: t('gallery.navigation.breadcrumb.crumbs.home'), href: href('home') },
    { label: t('gallery.navigation.breadcrumb.crumbs.documents') },
    { label: t('gallery.navigation.breadcrumb.crumbs.projects') },
    { label: t('gallery.navigation.breadcrumb.crumbs.project') },
    { label: t('gallery.navigation.breadcrumb.crumbs.mockups') },
  ])
  const QUESTIONS = ['install', 'theme', 'desktop'] as const
  const questions = $derived(
    QUESTIONS.map((value) => ({
      value,
      title: t(`gallery.navigation.accordion.questions.${value}`),
    })),
  )
  const STEPS = ['account', 'workspace', 'invitations'] as const
  const steps = $derived(
    STEPS.map((key) => ({
      title: t(`gallery.navigation.steps.items.${key}.title`),
      description: t(`gallery.navigation.steps.items.${key}.description`),
    })),
  )

  /**
   * A message whose values are code, cut into its pieces in order: the text between the values, and each value
   * marked as code, wherever the language puts it.
   */
  function withCode(
    key: MessageKey,
    code: Record<string, string>,
  ): { text: string; code: boolean }[] {
    const marker = '\u0000'
    const marked = Object.fromEntries(
      Object.keys(code).map((name) => [name, `${marker}${name}${marker}`]),
    )
    return t(key, marked)
      .split(marker)
      .map((text, index) =>
        index % 2 === 1 ? { text: code[text] ?? text, code: true } : { text, code: false },
      )
      .filter((piece) => piece.text !== '')
  }

  const answers = $derived({
    install: withCode('gallery.navigation.accordion.answers.install', {
      install: 'npm install',
      dev: 'npm run dev',
    }),
    theme: withCode('gallery.navigation.accordion.answers.theme', {
      token: '--accent',
      file: 'src/styles/theme.css',
      light: ':root',
      dark: ':root.dark',
    }),
    desktop: withCode('gallery.navigation.accordion.answers.desktop', { folder: 'src-tauri' }),
  })

  function chosen(index: number) {
    notify(t('gallery.navigation.breadcrumb.chosen', { level: crumbs[index]?.label ?? '' }))
  }
</script>

<div class="stack">
  <GallerySection title={t('gallery.navigation.sections.tabs')} files="AppTabs">
    <!-- @bodyshell-example tabs -->
    <AppTabs bind:value={tab} {tabs} label={t('gallery.navigation.tabs.label')}>
      {#snippet panel(value)}
        {#if value === 'activity'}
          <p class="gallery-note">{t('gallery.navigation.tabs.panels.activity')}</p>
        {:else if value === 'members'}
          <p class="gallery-note">{t('gallery.navigation.tabs.panels.members')}</p>
        {:else if value === 'settings'}
          <p class="gallery-note">{t('gallery.navigation.tabs.panels.settings')}</p>
        {/if}
      {/snippet}
    </AppTabs>
    <!-- @bodyshell-example-end -->
    <AppTabs
      bind:value={view}
      tabs={views}
      label={t('gallery.navigation.tabs.period')}
      variant="pill"
    >
      {#snippet panel(value)}
        {#if value === 'day'}
          <p class="gallery-note">{t('gallery.navigation.tabs.viewPanels.day')}</p>
        {:else if value === 'week'}
          <p class="gallery-note">{t('gallery.navigation.tabs.viewPanels.week')}</p>
        {:else if value === 'month'}
          <p class="gallery-note">{t('gallery.navigation.tabs.viewPanels.month')}</p>
        {/if}
      {/snippet}
    </AppTabs>
  </GallerySection>

  <GallerySection title={t('gallery.navigation.sections.breadcrumb')} files="AppBreadcrumb">
    <!-- @bodyshell-example breadcrumb -->
    <AppBreadcrumb items={crumbs} onselect={chosen} />
    <AppBreadcrumb
      items={crumbs}
      max={3}
      label={t('gallery.navigation.breadcrumb.collapsed')}
      onselect={chosen}
    />
    <!-- @bodyshell-example-end -->
  </GallerySection>

  <GallerySection title={t('gallery.navigation.sections.pagination')} files="AppPagination">
    <!-- @bodyshell-example pagination -->
    <AppPagination bind:page total={240} pageSize={10} />
    <!-- @bodyshell-example-end -->
    <p class="gallery-note">
      {t('gallery.navigation.pagination.summary', {
        page,
        pages: 24,
        first: (page - 1) * 10 + 1,
        last: page * 10,
      })}
    </p>
  </GallerySection>

  <GallerySection
    title={t('gallery.navigation.sections.accordion')}
    files="AppAccordion · AppCollapsible"
  >
    <!-- @bodyshell-example accordion -->
    <AppAccordion bind:value={openEntry} items={questions}>
      {#snippet panel(value)}
        {@const answer = QUESTIONS.find((key) => key === value)}
        {#if answer}
          {#each answers[answer] as piece, index (index)}{#if piece.code}<code>{piece.text}</code
              >{:else}{piece.text}{/if}{/each}
        {/if}
      {/snippet}
    </AppAccordion>
    <!-- @bodyshell-example-end -->
    <!-- @bodyshell-example collapsible -->
    <AppCollapsible bind:open={detailsOpen} title={t('gallery.navigation.accordion.collapsible')}>
      {t('gallery.navigation.accordion.details')}
    </AppCollapsible>
    <!-- @bodyshell-example-end -->
  </GallerySection>

  <GallerySection title={t('gallery.navigation.sections.steps')} files="AppStepper">
    <!-- @bodyshell-example stepper -->
    <AppStepper bind:value={step} {steps} label={t('gallery.navigation.steps.label')} />
    <!-- @bodyshell-example-end -->
    <div class="gallery-row">
      <AppButton size="sm" disabled={step <= 1} onclick={() => step--}>
        {t('gallery.navigation.steps.previous')}
      </AppButton>
      <AppButton size="sm" variant="primary" disabled={step >= steps.length} onclick={() => step++}>
        {t('gallery.navigation.steps.next')}
      </AppButton>
      <p class="gallery-note">
        {t('gallery.navigation.steps.current', { step, total: steps.length })}
      </p>
    </div>
  </GallerySection>
</div>

<style>
  code {
    font-family: var(--font-mono);
    font-size: 0.86em;
  }
</style>
