<script lang="ts">
  // The window: the title bar on top, the navigation rail on the left and the page on screen.
  import NavRail from './NavRail.svelte'
  import RouterView from './RouterView.svelte'
  import WindowBar from './WindowBar.svelte'
</script>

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
