<script lang="ts">
  // A small rounded label (a state, a count, a tag), neutral, accented, outlined or in a state's colour; an icon
  // put in it is sized to the text.
  import type { Snippet } from 'svelte'

  interface Props {
    variant?: 'neutral' | 'accent' | 'outline' | 'success' | 'warning' | 'danger'
    children?: Snippet
  }

  let { variant = 'neutral', children }: Props = $props()
</script>

<span class="badge badge--{variant}">
  {@render children?.()}
</span>

<style>
  .badge {
    display: inline-flex;
    flex: 0 0 auto;
    align-items: center;
    padding: 2px 9px;
    border: 1px solid transparent;
    border-radius: 999px;
    font-size: 0.75rem;
    font-weight: 600;
    gap: 5px;
    line-height: 1.4;
    white-space: nowrap;
  }

  .badge :global(svg) {
    width: 12px;
    height: 12px;
  }

  .badge--neutral {
    background: hsl(var(--fg) / 10%);
    color: hsl(var(--fg));
  }

  .badge--accent {
    background: hsl(var(--accent));
    color: hsl(var(--accent-fg));
  }

  .badge--outline {
    border-color: hsl(var(--line));
    color: hsl(var(--fg));
  }

  /* A state's colour tints the badge; the text leans toward the page's text so
     that it stays readable on the tint in both themes. */
  .badge--success {
    background: hsl(var(--success) / 16%);
    color: color-mix(in srgb, hsl(var(--success)) 60%, hsl(var(--fg)));
  }

  .badge--warning {
    background: hsl(var(--warning) / 18%);
    color: color-mix(in srgb, hsl(var(--warning)) 60%, hsl(var(--fg)));
  }

  .badge--danger {
    background: hsl(var(--danger) / 16%);
    color: color-mix(in srgb, hsl(var(--danger)) 60%, hsl(var(--fg)));
  }
</style>
