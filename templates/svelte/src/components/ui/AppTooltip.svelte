<script lang="ts">
  // A short label that shows on hover or keyboard focus. The element it describes is written by the caller, with
  // the props it is handed: `{#snippet trigger(props)}<button {...props}>…</button>{/snippet}`.
  import { Tooltip } from 'bits-ui'
  import type { Snippet } from 'svelte'

  interface Props {
    text: string
    side?: 'top' | 'right' | 'bottom' | 'left'
    trigger: Snippet<[Record<string, unknown>]>
  }

  let { text, side = 'top', trigger }: Props = $props()
</script>

<Tooltip.Root>
  <Tooltip.Trigger>
    {#snippet child({ props })}
      {@render trigger(props)}
    {/snippet}
  </Tooltip.Trigger>
  <Tooltip.Portal>
    <Tooltip.Content class="tooltip" {side} sideOffset={6}>
      {text}
    </Tooltip.Content>
  </Tooltip.Portal>
</Tooltip.Root>

<style>
  /* Global: the tooltip is drawn in a portal, outside this component. */
  :global(.tooltip) {
    z-index: 90;
    padding: 5px 9px;
    border: 1px solid hsl(var(--line));
    border-radius: var(--radius-sm);
    background: hsl(var(--panel));
    box-shadow: 0 6px 18px hsl(220 20% 6% / 28%);
    color: hsl(var(--fg));
    font-size: 0.78rem;
  }
</style>
