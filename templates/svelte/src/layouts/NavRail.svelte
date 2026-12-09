<script lang="ts">
  // The navigation rail: icons with a tooltip, or icons and names once unfolded (the choice is kept).
  import {
    House,
    // @bodyshell:if gallery
    LayoutGrid,
    // @bodyshell:end
    type LucideIcon,
    PanelLeftClose,
    PanelLeftOpen,
    Settings,
  } from '@lucide/svelte'
  import type { PageId } from '@/appearance/types'
  import AppTooltip from '@/components/ui/AppTooltip.svelte'
  import { t } from '@/i18n/index.svelte'
  import { href, router } from '@/router.svelte'
  import { appearance } from '@/stores/appearance.svelte'

  interface Link {
    name: PageId
    icon: LucideIcon
  }

  // Add a page here after declaring its route in `router.svelte.ts`; its name is the message `pages.<name>`.
  const mainLinks: Link[] = [
    { name: 'home', icon: House },
    // @bodyshell:if gallery
    { name: 'components', icon: LayoutGrid },
    // @bodyshell:end
  ]
  const bottomLinks: Link[] = [{ name: 'settings', icon: Settings }]

  const open = $derived(appearance.state.navOpen)
</script>

{#snippet railLink(link: Link)}
  {@const current = router.route.name === link.name}
  {#if open}
    <a class="rail__link" href={href(link.name)} aria-current={current ? 'page' : undefined}>
      <link.icon size={19} />
      <span class="rail__label">{t(`pages.${link.name}`)}</span>
    </a>
  {:else}
    <AppTooltip text={t(`pages.${link.name}`)} side="right">
      {#snippet trigger(props)}
        <a
          {...props}
          class="rail__link"
          href={href(link.name)}
          aria-label={t(`pages.${link.name}`)}
          aria-current={current ? 'page' : undefined}
        >
          <link.icon size={19} />
        </a>
      {/snippet}
    </AppTooltip>
  {/if}
{/snippet}

<nav class="rail" class:rail--open={open} aria-label={t('nav.label')}>
  <div class="rail__group">
    {#each mainLinks as link (link.name)}
      {@render railLink(link)}
    {/each}
  </div>
  <div class="rail__group">
    {#each bottomLinks as link (link.name)}
      {@render railLink(link)}
    {/each}
    <button
      class="rail__link"
      type="button"
      aria-expanded={open}
      aria-label={open ? t('nav.collapse') : t('nav.expand')}
      onclick={() => (appearance.state.navOpen = !open)}
    >
      {#if open}
        <PanelLeftClose size={19} />
        <span class="rail__label">{t('nav.collapse')}</span>
      {:else}
        <PanelLeftOpen size={19} />
      {/if}
    </button>
  </div>
</nav>

<style>
  .rail {
    display: flex;
    width: var(--rail-width);
    flex: 0 0 auto;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    padding: 8px 0;
    border-right: 1px solid hsl(var(--line));
    background: hsl(var(--bg-deep) / 70%);
    transition: width 0.15s ease-out;
  }

  .rail--open {
    width: 200px;
    align-items: stretch;
    padding: 8px 6px;
  }

  .rail__group {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .rail__link {
    position: relative;
    display: flex;
    width: 36px;
    height: 36px;
    flex: 0 0 auto;
    align-items: center;
    justify-content: center;
    padding: 0;
    border: 0;
    border-radius: var(--radius);
    background: transparent;
    color: hsl(var(--icon));
    gap: 10px;
    text-decoration: none;
    transition:
      background 0.15s ease-out,
      color 0.15s ease-out;
  }

  .rail--open .rail__link {
    width: 100%;
    justify-content: flex-start;
    padding: 0 9px;
  }

  .rail__label {
    overflow: hidden;
    color: hsl(var(--fg));
    font-size: 0.88rem;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .rail__link:hover {
    background: hsl(var(--fg) / 8%);
    color: hsl(var(--fg));
  }

  .rail__link[aria-current='page'] {
    background: hsl(var(--panel) / 72%);
    color: hsl(var(--fg));
  }

  /* Marks the current page with a short accent bar on the rail's edge. */
  .rail__link[aria-current='page']::before {
    position: absolute;
    top: 9px;
    bottom: 9px;
    left: -6px;
    width: 3px;
    border-radius: 99px;
    background: hsl(var(--accent));
    content: '';
  }

  @media (prefers-reduced-motion: reduce) {
    .rail,
    .rail__link {
      transition: none;
    }
  }
</style>
