<script lang="ts">
  // A card of details that shows when the pointer rests on an element (a link, most often) or when it takes the
  // keyboard focus. The caller writes that element with the props it is handed (`trigger(props)`).
  import { LinkPreview } from 'bits-ui'
  import type { Snippet } from 'svelte'
  import './shared/popup.css'

  interface Props {
    side?: 'top' | 'right' | 'bottom' | 'left'
    align?: 'start' | 'center' | 'end'
    /** Milliseconds the pointer rests before the card opens. */
    openDelay?: number
    /** The element the card describes, drawn with the props it is handed. */
    trigger: Snippet<[Record<string, unknown>]>
    /** The content of the card. */
    children: Snippet
  }

  let { side = 'bottom', align = 'center', openDelay = 400, trigger, children }: Props = $props()
</script>

<LinkPreview.Root {openDelay} closeDelay={150}>
  <LinkPreview.Trigger>
    {#snippet child({ props })}
      <!-- The element keeps its own role: a link stays a link, not a button. -->
      {@render trigger({ ...props, role: undefined })}
    {/snippet}
  </LinkPreview.Trigger>
  <LinkPreview.Portal>
    <LinkPreview.Content class="popup popup--panel hover-card" {side} {align} sideOffset={6}>
      {@render children()}
    </LinkPreview.Content>
  </LinkPreview.Portal>
</LinkPreview.Root>

<style>
  /* Global: the card is drawn in a portal, outside this component. */
  :global(.hover-card) {
    max-width: min(320px, calc(100vw - 16px));
  }
</style>
