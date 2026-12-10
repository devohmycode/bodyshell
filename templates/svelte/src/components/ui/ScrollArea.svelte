<script lang="ts">
  // A box whose content scrolls past a height, with thin scrollbars drawn in the theme instead of the
  // system's. With a `label`, the keyboard can reach it and scroll it with the arrow keys.
  import { ScrollArea } from 'bits-ui'
  import type { Snippet } from 'svelte'

  interface Props {
    /** Any CSS length; past it, the content scrolls. */
    maxHeight?: string
    /** Names the area for a screen reader, and lets the keyboard reach it to scroll. */
    label?: string
    /** When the scrollbars show: on hover, while scrolling, or always. */
    type?: 'hover' | 'scroll' | 'always' | 'auto'
    /** Added to the area's own class (a border, a radius). */
    class?: string
    children?: Snippet
  }

  let { maxHeight, label, type = 'hover', class: extra, children }: Props = $props()
</script>

<ScrollArea.Root class={extra ? `scroll ${extra}` : 'scroll'} {type}>
  <ScrollArea.Viewport
    class="scroll__viewport"
    style={maxHeight ? `max-height: ${maxHeight}` : undefined}
    role={label ? 'region' : undefined}
    aria-label={label}
    tabindex={label ? 0 : undefined}
  >
    {@render children?.()}
  </ScrollArea.Viewport>
  <ScrollArea.Scrollbar class="scroll__bar" orientation="vertical">
    <ScrollArea.Thumb class="scroll__thumb" />
  </ScrollArea.Scrollbar>
  <ScrollArea.Scrollbar class="scroll__bar" orientation="horizontal">
    <ScrollArea.Thumb class="scroll__thumb" />
  </ScrollArea.Scrollbar>
  <ScrollArea.Corner />
</ScrollArea.Root>

<style>
  /* Global: every part is drawn by a Bits UI component, outside this component's scope. */
  :global(.scroll) {
    position: relative;
    overflow: hidden;
  }

  :global(.scroll .scroll__viewport) {
    width: 100%;
    height: 100%;
    border-radius: inherit;
  }

  :global(.scroll .scroll__viewport:focus-visible) {
    outline: 2px solid hsl(var(--accent) / 70%);
    outline-offset: -2px;
  }

  :global(.scroll .scroll__bar) {
    display: flex;
    padding: 2px;
    touch-action: none;
    user-select: none;
  }

  :global(.scroll .scroll__bar[data-orientation='vertical']) {
    width: 10px;
  }

  :global(.scroll .scroll__bar[data-orientation='horizontal']) {
    height: 10px;
    flex-direction: column;
  }

  :global(.scroll .scroll__thumb) {
    position: relative;
    flex: 1;
    border-radius: 999px;
    background: hsl(var(--fg) / 28%);
  }

  :global(.scroll .scroll__thumb:hover) {
    background: hsl(var(--fg) / 42%);
  }
</style>
