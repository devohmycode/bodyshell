<script lang="ts">
  // A dialog that asks to confirm an action, with a confirm and a cancel button. Unlike AppDialog it does not
  // close on a click outside: it waits for an answer. The focus starts on Cancel; Escape closes it.
  import { AlertDialog } from 'bits-ui'
  import type { Snippet } from 'svelte'
  import AppButton from '@/components/ui/AppButton.svelte'
  import { t } from '@/i18n/index.svelte'
  import './shared/dialog.css'

  interface Props {
    open: boolean
    title: string
    description?: string
    confirmLabel?: string
    cancelLabel?: string
    /** The action cannot be undone: the confirm button takes the danger colour. */
    danger?: boolean
    children?: Snippet
    onconfirm?: () => void
    oncancel?: () => void
  }

  let {
    open = $bindable(),
    title,
    description,
    confirmLabel,
    cancelLabel,
    danger = false,
    children,
    onconfirm,
    oncancel,
  }: Props = $props()

  let cancelButton = $state<HTMLElement | null>(null)

  // The focus starts on Cancel, the harmless answer, rather than on the panel.
  function focusCancel(event: Event) {
    event.preventDefault()
    requestAnimationFrame(() => cancelButton?.focus({ preventScroll: true }))
  }

  // The confirm button does not close the dialog by itself, unlike the cancel button.
  function confirm() {
    open = false
    onconfirm?.()
  }

  // The cancel button closes on Enter or Space at the key press, so no click follows: tell the caller here.
  function cancelByKey(event: KeyboardEvent) {
    if (event.key === 'Enter' || event.key === ' ') oncancel?.()
  }
</script>

<AlertDialog.Root bind:open>
  <AlertDialog.Portal>
    <AlertDialog.Overlay class="dialog__backdrop" />
    <AlertDialog.Content
      class="dialog__panel"
      style="--dialog-width: 420px"
      onOpenAutoFocus={focusCancel}
    >
      <AlertDialog.Title class="dialog__title">{title}</AlertDialog.Title>
      {#if description}
        <AlertDialog.Description class="dialog__description">{description}</AlertDialog.Description>
      {/if}
      {#if children}
        <div class="dialog__body">
          {@render children()}
        </div>
      {/if}
      <footer class="dialog__footer">
        <AlertDialog.Cancel
          bind:ref={cancelButton}
          onclick={() => oncancel?.()}
          onkeydown={cancelByKey}
        >
          {#snippet child({ props })}
            <AppButton {...props} variant="ghost">{cancelLabel ?? t('common.cancel')}</AppButton>
          {/snippet}
        </AlertDialog.Cancel>
        <AlertDialog.Action onclick={confirm}>
          {#snippet child({ props })}
            <AppButton {...props} variant={danger ? 'danger' : 'primary'}>
              {confirmLabel ?? t('common.confirm')}
            </AppButton>
          {/snippet}
        </AlertDialog.Action>
      </footer>
    </AlertDialog.Content>
  </AlertDialog.Portal>
</AlertDialog.Root>
