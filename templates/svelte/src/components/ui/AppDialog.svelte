<script lang="ts">
  // A modal dialog with a title, a close button, a body and an optional footer. Focus stays inside while it is
  // open; Escape or a click on the backdrop closes it.
  import { X } from '@lucide/svelte'
  import { Dialog } from 'bits-ui'
  import type { Snippet } from 'svelte'
  import { t } from '@/i18n/index.svelte'
  import './shared/dialog.css'

  interface Props {
    open: boolean
    title: string
    description?: string
    width?: string
    children?: Snippet
    footer?: Snippet
  }

  let {
    open = $bindable(),
    title,
    description,
    width = '520px',
    children,
    footer,
  }: Props = $props()
</script>

<Dialog.Root bind:open>
  <Dialog.Portal>
    <Dialog.Overlay class="dialog__backdrop" />
    <Dialog.Content class="dialog__panel" style="--dialog-width: {width}">
      <header class="dialog__header">
        <Dialog.Title class="dialog__title">{title}</Dialog.Title>
        <Dialog.Close class="icon-button" aria-label={t('common.close')}>
          <X size={16} />
        </Dialog.Close>
      </header>
      {#if description}
        <Dialog.Description class="dialog__description">{description}</Dialog.Description>
      {/if}
      <div class="dialog__body">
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
