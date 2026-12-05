<script lang="ts">
  // A panel that slides in from an edge of the window, with a title, a close button, a body and an optional
  // footer. Like a dialog, focus stays inside while it is open; Escape or a click on the backdrop closes it.
  import { X } from '@lucide/svelte'
  import { Dialog } from 'bits-ui'
  import type { Snippet } from 'svelte'
  import { t } from '@/i18n/index.svelte'
  import './shared/dialog.css'

  interface Props {
    open: boolean
    title: string
    description?: string
    /** The edge of the window the panel slides from. */
    side?: 'right' | 'left' | 'top' | 'bottom'
    /** Any CSS length: the width of a side panel, the height of a top or bottom one. */
    size?: string
    children?: Snippet
    footer?: Snippet
  }

  let {
    open = $bindable(),
    title,
    description,
    side = 'right',
    size = '380px',
    children,
    footer,
  }: Props = $props()
</script>

<Dialog.Root bind:open>
  <Dialog.Portal>
    <Dialog.Overlay class="dialog__backdrop" />
    <Dialog.Content class="sheet sheet--{side}" style="--sheet-size: {size}">
      <header class="dialog__header">
        <Dialog.Title class="dialog__title">{title}</Dialog.Title>
        <Dialog.Close class="icon-button" aria-label={t('common.close')}>
          <X size={16} />
        </Dialog.Close>
      </header>
      {#if description}
        <Dialog.Description class="dialog__description">{description}</Dialog.Description>
      {/if}
      <div class="dialog__body sheet__body">
        {@render children?.()}
      </div>
      {#if footer}
        <footer class="dialog__footer">
          {@render footer()}
        </footer>
      {/if}
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>

<style>
  /* Global: the panel is a bits-ui part, drawn in a portal. */
  :global(.sheet) {
    position: fixed;
    z-index: 41;
    display: flex;
    flex-direction: column;
    padding: 18px;
    backdrop-filter: blur(24px);
    background: hsl(var(--panel) / 92%);
    box-shadow: var(--shadow);
    color: hsl(var(--fg));
  }

  .sheet__body {
    min-height: 0;
    flex: 1;
    overflow: auto;
  }

  :global(.sheet--right),
  :global(.sheet--left) {
    top: 0;
    bottom: 0;
    width: min(var(--sheet-size), calc(100% - 32px));
  }

  :global(.sheet--right) {
    right: 0;
    border-left: 1px solid hsl(var(--line));
    --sheet-from: translateX(100%);
  }

  :global(.sheet--left) {
    left: 0;
    border-right: 1px solid hsl(var(--line));
    --sheet-from: translateX(-100%);
  }

  :global(.sheet--top),
  :global(.sheet--bottom) {
    right: 0;
    left: 0;
    height: min(var(--sheet-size), calc(100% - 32px));
  }

  :global(.sheet--top) {
    top: 0;
    border-bottom: 1px solid hsl(var(--line));
    --sheet-from: translateY(-100%);
  }

  :global(.sheet--bottom) {
    bottom: 0;
    border-top: 1px solid hsl(var(--line));
    --sheet-from: translateY(100%);
  }

  :global(.sheet[data-state="open"]) {
    animation: sheet-in 0.2s ease-out;
  }

  @keyframes sheet-in {
    from {
      transform: var(--sheet-from);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    :global(.sheet[data-state="open"]) {
      animation: none;
    }
  }
</style>
