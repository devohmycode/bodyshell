<script lang="ts">
  // A floating panel opened by a click on its trigger, for a short form or some details. The caller writes the
  // trigger with the props it is handed (`trigger(props)`); the content is handed a function that closes it.
  import { Popover } from 'bits-ui'
  import type { Snippet } from 'svelte'
  import './shared/popup.css'

  interface Props {
    open?: boolean
    side?: 'top' | 'right' | 'bottom' | 'left'
    align?: 'start' | 'center' | 'end'
    /** Any CSS length; the content sets the width without one. */
    width?: string
    /** The element that opens the popover, drawn with the props it is handed. */
    trigger: Snippet<[Record<string, unknown>]>
    /** The content of the panel, handed a function that closes it. */
    children: Snippet<[() => void]>
  }

  let {
    open = $bindable(false),
    side = 'bottom',
    align = 'center',
    width,
    trigger,
    children,
  }: Props = $props()

  function close() {
    open = false
  }
</script>

<Popover.Root bind:open>
  <Popover.Trigger>
    {#snippet child({ props })}
      {@render trigger(props)}
    {/snippet}
  </Popover.Trigger>
  <Popover.Portal>
    <Popover.Content
      class="popup popup--panel popover"
      {side}
      {align}
      sideOffset={6}
      style={width ? `width: ${width}` : undefined}
    >
      {@render children(close)}
    </Popover.Content>
  </Popover.Portal>
</Popover.Root>

<style>
  /* Global: the popover is drawn in a portal, outside this component. */
  :global(.popover) {
    max-width: min(360px, calc(100vw - 16px));
  }

  :global(.popover:focus-visible) {
    outline: 2px solid hsl(var(--accent) / 70%);
    outline-offset: 2px;
  }
</style>
