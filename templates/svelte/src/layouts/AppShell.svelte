<script lang="ts">
  // The window: the title bar on top, the navigation rail on the left and the page on screen.
  import NavRail from './NavRail.svelte'
  import RouterView from './RouterView.svelte'
  import WindowBar from './WindowBar.svelte'
  import { onMount } from 'svelte'
  import { t } from '@/i18n/index.svelte'
  import { appearance } from '@/stores/appearance.svelte'
  import { bindCommands, defaults, followSystem, readInteractions } from '@/interactions'
  let palette: HTMLDialogElement
  function runCommand(key: string, value?: string) {
    if (key === 'mode') appearance.state.theme = value === 'dark' ? 'dark' : 'light'
    else
      appearance.state.interactions =
        key === 'reset'
          ? { ...defaults }
          : readInteractions({ ...appearance.state.interactions, [key]: value })
  }
  onMount(() => {
    const stop = followSystem(() => appearance.state.interactions)
    const unbind = bindCommands(palette)
    return () => {
      stop()
      unbind()
    }
  })
</script>

<dialog data-commands bind:this={palette} aria-label={t('interactions.commands')}>
  <strong>{t('interactions.commands')}</strong>
  <input type="search" aria-label={t('interactions.search')} />
  <span role="status">{t('interactions.empty')}</span>
  <button type="button" id="command-darkMode" data-action onclick={() => runCommand('mode', 'dark')}
    >{t('interactions.darkMode')}</button
  >
  <button
    type="button"
    id="command-lightMode"
    data-action
    onclick={() => runCommand('mode', 'light')}>{t('interactions.lightMode')}</button
  >
  <button
    type="button"
    id="command-compactMode"
    data-action
    onclick={() => runCommand('density', 'compact')}>{t('interactions.compactMode')}</button
  >
  <button
    type="button"
    id="command-reduceMode"
    data-action
    onclick={() => runCommand('motion', 'reduced')}>{t('interactions.reduceMode')}</button
  >
  <button
    type="button"
    id="command-opaqueMode"
    data-action
    onclick={() => runCommand('surface', 'opaque')}>{t('interactions.opaqueMode')}</button
  >
  <button
    type="button"
    id="command-reset"
    data-action
    data-local
    onclick={() => runCommand('reset')}>{t('interactions.reset')}</button
  >
  <button type="button">{t('interactions.close')}</button>
</dialog>
<div class="app-shell">
  <WindowBar />
  <div class="app-shell__body">
    <NavRail />
    <div class="app-shell__content">
      <RouterView />
    </div>
  </div>
</div>

<style>
  .app-shell {
    display: flex;
    height: 100%;
    flex-direction: column;
  }

  .app-shell__body {
    display: flex;
    min-height: 0;
    flex: 1;
  }

  .app-shell__content {
    min-width: 0;
    flex: 1;
  }
</style>
