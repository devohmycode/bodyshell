<script lang="ts">
  // The Components page: every component of the template, live, in the current theme, one family per tab.
  // Handy while building; remove it before shipping (it is the `gallery` module).
  import AppTabs from '@/components/ui/AppTabs.svelte'
  import { t, tSplit } from '@/i18n/index.svelte'
  import { replace, router } from '@/router.svelte'
  import GalleryControls from './gallery/GalleryControls.svelte'
  import GalleryDisplay from './gallery/GalleryDisplay.svelte'
  import GalleryFields from './gallery/GalleryFields.svelte'
  // @bodyshell:if glass
  import GalleryGlass from './gallery/GalleryGlass.svelte'
  // @bodyshell:end
  import GalleryNavigation from './gallery/GalleryNavigation.svelte'
  import GalleryOverlays from './gallery/GalleryOverlays.svelte'
  import './gallery/gallery.css'

  const FAMILIES = [
    'controls',
    'fields',
    'display',
    'navigation',
    'overlays',
    // @bodyshell:if glass
    'glass',
    // @bodyshell:end
  ] as const
  type Family = (typeof FAMILIES)[number]

  const families = $derived(
    FAMILIES.map((value) => ({ value, label: t(`gallery.families.${value}`) })),
  )

  // The family on screen is in the address, so that a link or a reload comes back to it.
  const family = $derived<Family>(
    FAMILIES.find((item) => item === router.route.query.family) ?? 'controls',
  )

  const [leadBefore, leadAfter] = $derived(tSplit('gallery.lead', 'folder'))
</script>

<div class="gallery">
  <div class="gallery__inner">
    <h1 class="shell__title">{t('pages.components')}</h1>
    <p class="gallery__lead">{leadBefore}<code>src/components/ui</code>{leadAfter}</p>

    <AppTabs
      value={family}
      tabs={families}
      label={t('gallery.familiesLabel')}
      variant="pill"
      onchange={(value) => replace('components', {}, { family: value })}
    >
      {#snippet panel(value)}
        {#if value === 'controls'}
          <GalleryControls />
        {:else if value === 'fields'}
          <GalleryFields />
        {:else if value === 'display'}
          <GalleryDisplay />
        {:else if value === 'navigation'}
          <GalleryNavigation />
        {:else if value === 'overlays'}
          <GalleryOverlays />
          <!-- @bodyshell:if glass -->
        {:else if value === 'glass'}
          <!-- Its stages watch what they show and take pictures of it: mounted only while the tab is open. -->
          {#if family === 'glass'}
            <GalleryGlass />
          {/if}
          <!-- @bodyshell:end -->
        {/if}
      {/snippet}
    </AppTabs>
  </div>
</div>

<style>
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
