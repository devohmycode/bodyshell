<script lang="ts">
  // A section of the Components page: a title, the file names of the components shown, and the components.
  import type { Snippet } from 'svelte'

  interface Props {
    title: string
    /** The components shown, as their file names. */
    files?: string
    layout?: 'stack' | 'row' | 'grid'
    children?: Snippet
  }

  let { title, files, layout = 'stack', children }: Props = $props()
</script>

<section class="card">
  <div class="card__main">
    <h2 class="card__title">{title}</h2>
    {#if files}
      <span class="gallery-note gallery-name">{files}</span>
    {/if}
  </div>
  <div class="card__nested section__body gallery-{layout}">
    {@render children?.()}
  </div>
</section>

<style>
  .section__body {
    padding-top: 16px;
  }
</style>
