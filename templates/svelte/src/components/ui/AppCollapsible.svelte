<script lang="ts">
  // A title that opens or closes the content under it, on a click, Enter or Space; its arrow turns to show
  // which.
  import { ChevronRight } from '@lucide/svelte'
  import { Collapsible } from 'bits-ui'
  import type { Snippet } from 'svelte'

  interface Props {
    title: string
    open?: boolean
    disabled?: boolean
    children?: Snippet
  }

  let { title, open = $bindable(false), disabled = false, children }: Props = $props()
</script>

<Collapsible.Root class="collapsible" bind:open {disabled}>
  <Collapsible.Trigger class="collapsible__trigger">
    <ChevronRight class="collapsible__chevron" size={16} aria-hidden="true" />
    {title}
  </Collapsible.Trigger>
  <Collapsible.Content class="collapsible__content">
    <div class="collapsible__body">
      {@render children?.()}
    </div>
  </Collapsible.Content>
</Collapsible.Root>

<style>
  /* Global: the parts are drawn by Bits UI components, outside this component's scope. */
  :global(.collapsible__trigger) {
    display: flex;
    width: 100%;
    align-items: center;
    padding: 7px 8px;
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    color: hsl(var(--fg));
    font-size: 0.9rem;
    font-weight: 500;
    gap: 8px;
    text-align: start;
    transition: background 0.15s ease-out;
  }

  :global(.collapsible__trigger:hover:not(:disabled)) {
    background: hsl(var(--fg) / 8%);
  }

  :global(.collapsible__chevron) {
    flex: 0 0 auto;
    color: hsl(var(--icon));
    transition: transform 0.2s ease-out;
  }

  :global(.collapsible__trigger[data-state='open'] .collapsible__chevron) {
    transform: rotate(90deg);
  }

  :global(.collapsible__content) {
    overflow: hidden;
  }

  :global(.collapsible__content[data-state='open']) {
    animation: collapsible-open 0.2s ease-out;
  }

  :global(.collapsible__content[data-state='closed']) {
    animation: collapsible-close 0.2s ease-out;
  }

  .collapsible__body {
    padding: 6px 8px 8px 32px;
    color: hsl(var(--muted));
    font-size: 0.88rem;
    line-height: 1.55;
  }

  @keyframes collapsible-open {
    from {
      height: 0;
    }

    to {
      height: var(--bits-collapsible-content-height);
    }
  }

  @keyframes collapsible-close {
    from {
      height: var(--bits-collapsible-content-height);
    }

    to {
      height: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    :global(.collapsible__content),
    :global(.collapsible__chevron) {
      animation: none !important;
      transition: none;
    }
  }
</style>
