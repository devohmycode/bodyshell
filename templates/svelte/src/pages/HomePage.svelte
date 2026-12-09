<script lang="ts">
  // The home page: a media banner (it can be hidden in the settings) and the first cards of the app.
  import { Image, Settings, SlidersHorizontal } from '@lucide/svelte'
  import { builtinMediaUrl } from '@/appearance/catalog'
  import MediaSurface from '@/components/MediaSurface.svelte'
  import { t } from '@/i18n/index.svelte'
  import { isAway } from '@/lib/idle.svelte'
  import { href } from '@/router.svelte'
  import { appearance } from '@/stores/appearance.svelte'

  const state = appearance.state

  const bannerSrc = $derived(
    state.bannerMedia.source === 'custom' && state.bannerMedia.url
      ? state.bannerMedia.url
      : builtinMediaUrl(state.bannerMedia.id),
  )

  const pauseBanner = $derived(state.pauseBannerVideo && isAway())
</script>

<main class="home">
  {#if state.showBanner}
    <section class="banner">
      <MediaSurface src={bannerSrc} kind={state.bannerMedia.kind} paused={pauseBanner} />
      <div class="banner__fade banner__fade--top"></div>
      <div class="banner__fade banner__fade--bottom"></div>
      <div class="banner__tools">
        <h1>{t('pages.home')}</h1>
        <button
          class="icon-button"
          type="button"
          aria-label={t('home.changeBanner')}
          onclick={() => appearance.openMediaDialog('banner')}
        >
          <Image size={16} />
        </button>
      </div>
    </section>
  {/if}

  <section class="home__content">
    <header>
      {#if !state.showBanner}
        <h1>{t('pages.home')}</h1>
      {/if}
      <a class="outline-button" href={href('settings', { section: 'appearance' })}>
        <SlidersHorizontal size={15} />
        {t('home.adjustAppearance')}
      </a>
    </header>

    <div class="home__grid">
      <article class="sample">
        <Settings size={18} />
        <div>
          <strong>Bodyshell</strong>
          <p>{t('home.sample')}</p>
        </div>
      </article>
    </div>
  </section>
</main>

<style>
  .home {
    height: 100%;
    overflow: auto;
  }

  .banner {
    position: relative;
    height: min(46vh, 420px);
    min-height: 240px;
  }

  .banner :global(.surface) {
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
</style>
