<script lang="ts">
  // A key of the keyboard, as in a shortcut: <KbdKey>Ctrl</KbdKey> + <KbdKey>K</KbdKey>.
  import type { Snippet } from 'svelte'

  let { children }: { children?: Snippet } = $props()
</script>

<kbd class="kbd">{@render children?.()}</kbd>

<style>
  .kbd {
    display: inline-flex;
    min-width: 20px;
    height: 20px;
    align-items: center;
    justify-content: center;
    padding: 0 5px;
    border: 1px solid hsl(var(--line));
    border-bottom-width: 2px;
    border-radius: 5px;
    background: hsl(var(--input) / 70%);
    color: hsl(var(--muted));
    font-family: inherit;
    font-size: 0.72rem;
    font-weight: 600;
    white-space: nowrap;
  }
</style>
