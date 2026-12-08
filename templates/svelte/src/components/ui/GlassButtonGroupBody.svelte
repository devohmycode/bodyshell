<script lang="ts">
  // One body of glass in a GlassButtonGroup: the items inside it swell, follow and light as one piece. Inverse
  // glass takes the text colour, surface glass the card's, clear glass the stage's tint.
  import type { Snippet } from 'svelte'
  import type { Material } from './shared/glass/parts/button-group'

  interface Props {
    /** The body's glass: inverse (the text colour), surface (the card's, default) or clear. */
    material?: Material
    /** Its items: GlassButtonGroupItem. */
    children?: Snippet
  }

  let { material = 'surface', children }: Props = $props()
</script>

<div class={['glass-body', `glass-body--${material}`]} data-glass-body="" data-material={material}>
  {@render children?.()}
</div>

<style>
  .glass-body {
    display: inline-flex;
    height: 40px;
    align-items: center;
    padding: 4px;
    border-radius: 999px;
    touch-action: none;
    transform-origin: center;
    user-select: none;
  }

  .glass-body--inverse {
    color: hsl(var(--panel));
  }

  .glass-body--surface {
    color: hsl(var(--fg));
  }

  /* Clear glass: its text is light over a dark picture (data-tone, set by the glass). */
  .glass-body--clear,
  .glass-body--clear:global([data-tone="dark"]) {
    color: hsl(var(--fg));
  }

  .glass-body--clear:global([data-tone="light"]) {
    color: hsl(var(--bg));
  }

  :global(:root.dark) .glass-body--clear:global([data-tone="dark"]) {
    color: hsl(var(--bg));
  }

  :global(:root.dark) .glass-body--clear:global([data-tone="light"]) {
    color: hsl(var(--fg));
  }

  /* Before the first picture, and without WebGL2: plain colours. */
  :global([data-glass="css"]) .glass-body--inverse,
  :global([data-glass="wait"]) .glass-body--inverse {
    background: hsl(var(--fg));
  }

  :global([data-glass="css"]) .glass-body--surface,
  :global([data-glass="wait"]) .glass-body--surface {
    background: hsl(var(--panel));
  }

  :global([data-glass="css"]) .glass-body--clear,
  :global([data-glass="wait"]) .glass-body--clear {
    backdrop-filter: blur(6px);
    background: hsl(var(--bg) / 60%);
  }
</style>
