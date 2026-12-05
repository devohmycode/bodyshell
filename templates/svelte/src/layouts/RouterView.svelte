<script lang="ts">
  // The page of the current address, loaded the first time it opens.
  import type { Component } from 'svelte'
  import { loadPage, router } from '@/router.svelte'

  let Page = $state<Component | null>(null)

  $effect(() => {
    const name = router.route.name
    let current = true
    void loadPage(name).then((page) => {
      if (current) Page = page
    })
    return () => {
      current = false
    }
  })
</script>

{#if Page}
  <Page />
{/if}
