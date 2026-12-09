<script lang="ts">
  // The Settings page: categories on the left, the chosen one on the right. The address names the category;
  // without one, the last category opened comes back.
  import AppearancePanel from '@/components/AppearancePanel.svelte'
  import LanguageSettings from '@/components/LanguageSettings.svelte'
  import { t } from '@/i18n/index.svelte'
  import { href, replace, router } from '@/router.svelte'
  import { appearance } from '@/stores/appearance.svelte'

  // Replace these with the sections of your app; `general` holds the language and `appearance` the look.
  const sections = ['general', 'appearance', 'shortcuts', 'about'] as const
  type SectionId = (typeof sections)[number]

  function isSection(value: unknown): value is SectionId {
    return sections.some((section) => section === value)
  }

  const current = $derived<SectionId>(
    isSection(appearance.state.section) ? appearance.state.section : 'appearance',
  )

  $effect(() => {
    // This page stays on screen while the next one loads: it only answers its own address.
    if (router.route.name !== 'settings') return
    const section = router.route.params.section
    if (isSection(section)) appearance.state.section = section
    else replace('settings', { section: current })
  })
</script>

<div class="shell">
  <h1 class="shell__title">{t('pages.settings')}</h1>
  <div class="brand">
    <span class="brand__mark">B</span>
    <p class="brand__text">{t('settings.intro')}</p>
  </div>
  <hr class="shell__rule" />
  <div class="workspace">
    <nav class="side-nav" aria-label={t('settings.categories')}>
      {#each sections as section (section)}
        <a
          href={href('settings', { section })}
          aria-current={current === section ? 'page' : undefined}
        >
          {t(`settings.sections.${section}`)}
        </a>
      {/each}
    </nav>
    <main class="panel">
      <h2 class="panel__heading">{t(`settings.sections.${current}`)}</h2>
      {#if current === 'general'}
        <LanguageSettings />
      {:else if current === 'appearance'}
        <AppearancePanel />
      {:else}
        <section class="card">
          <div class="card__main">
            <p class="brand__text">{t('settings.example')}</p>
          </div>
        </section>
      {/if}
    </main>
  </div>
</div>
