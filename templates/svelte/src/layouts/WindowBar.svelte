<script lang="ts">
  // The title bar: the app's mark and name, the page on screen and, in the desktop shell, the window buttons.
  // @bodyshell:if desktop
  import { Minus, Square, X } from '@lucide/svelte'
  // @bodyshell:end
  import { t } from '@/i18n/index.svelte'
  // @bodyshell:if desktop
  import { closeWindow, isTauri, minimizeWindow, toggleMaximizeWindow } from '@/platform/window'
  // @bodyshell:end
  import { router } from '@/router.svelte'
</script>

<!-- `data-tauri-drag-region` lets the bar move the frameless Tauri window. It does nothing in a browser. -->
<header class="window-bar" data-tauri-drag-region>
  <span class="window-bar__mark" aria-hidden="true">B</span>
  <span class="window-bar__title" data-tauri-drag-region>Bodyshell</span>
  <span class="window-bar__page" data-tauri-drag-region>{t(`pages.${router.route.name}`)}</span>
  <!-- @bodyshell:if desktop -->
  {#if isTauri}
    <div class="window-bar__controls">
      <button type="button" aria-label={t('window.minimize')} onclick={() => minimizeWindow()}>
        <Minus size={15} />
      </button>
      <button
        type="button"
        aria-label={t('window.maximize')}
        onclick={() => toggleMaximizeWindow()}
      >
        <Square size={12} />
      </button>
      <button
        class="window-bar__close"
        type="button"
        aria-label={t('common.close')}
        onclick={() => closeWindow()}
      >
        <X size={16} />
      </button>
    </div>
  {/if}
  <!-- @bodyshell:end -->
</header>

<style>
  .window-bar {
    display: flex;
    height: var(--bar-height);
    flex: 0 0 auto;
    align-items: center;
    padding-left: 9px;
    border-bottom: 1px solid hsl(var(--line));
    background: hsl(var(--bg-deep) / 70%);
    gap: 10px;
    user-select: none;
  }

  .window-bar__mark {
    display: grid;
    width: 26px;
    height: 26px;
    flex: 0 0 auto;
    border-radius: var(--radius-sm);
    background: linear-gradient(160deg, hsl(200 10% 62%), hsl(220 12% 34%));
    color: hsl(var(--on-colour));
    font-size: 0.82rem;
    font-weight: 650;
    place-items: center;
  }

  .window-bar__title {
    color: hsl(var(--fg));
    font-size: 0.86rem;
    font-weight: 600;
  }

  .window-bar__page {
    flex: 1;
    align-self: stretch;
    color: hsl(var(--muted));
    font-size: 0.86rem;
    line-height: var(--bar-height);
  }

  /* @bodyshell:if desktop */
  .window-bar__controls {
    display: flex;
    align-self: stretch;
  }

  .window-bar__controls button {
    display: grid;
    width: 46px;
    padding: 0;
    border: 0;
    background: transparent;
    color: hsl(var(--icon));
    place-items: center;
  }

  .window-bar__controls button:hover {
    background: hsl(var(--fg) / 10%);
    color: hsl(var(--fg));
  }

  .window-bar__controls .window-bar__close:hover {
    background: hsl(4 72% 48%);
    color: hsl(var(--on-colour));
  }
  /* @bodyshell:end */
</style>
