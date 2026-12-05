<script lang="ts">
  // The whole app: the window with its pages, the frosted veil over it, and what opens above everything.
  import { Tooltip } from 'bits-ui'
  import BackgroundDialog from '@/components/BackgroundDialog.svelte'
  import ToastHost from '@/components/ui/ToastHost.svelte'
  import VisualOverlay from '@/components/VisualOverlay.svelte'
  import AppShell from '@/layouts/AppShell.svelte'
  import { isAway } from '@/lib/idle.svelte'
  import { router } from '@/router.svelte'
  import { appearance } from '@/stores/appearance.svelte'

  // The page on screen decides which overlay settings apply when pages have their own.
  $effect(() => {
    appearance.setPage(router.route.name)
  })

  const pauseOverlay = $derived(appearance.state.pauseOverlayVideo && isAway())
</script>

<Tooltip.Provider delayDuration={400}>
  <div
    class="app-stage"
    style:--style-brightness={appearance.state.filters.brightness}
    style:--style-contrast={appearance.state.filters.contrast}
  >
    <AppShell />
    {#if appearance.state.effectsEnabled}
      <VisualOverlay overlay={appearance.activeOverlay} paused={pauseOverlay} />
    {/if}
  </div>
  <BackgroundDialog />
  <!-- @bodyshell-example toast-host -->
  <!-- Once per app; notify('Saved', 'success') from lib/toasts.svelte shows a notice. -->
  <ToastHost />
  <!-- @bodyshell-example-end -->
</Tooltip.Provider>
