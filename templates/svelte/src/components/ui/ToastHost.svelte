<script lang="ts">
  // Draws the toasts pushed with `notify()` (lib/toasts.svelte.ts), in the bottom right corner.
  import { CircleAlert, CircleCheck, Info, X } from '@lucide/svelte'
  import { fly } from 'svelte/transition'
  import { t } from '@/i18n/index.svelte'
  import { dismiss, toasts } from '@/lib/toasts.svelte'

  const icons = {
    info: Info,
    success: CircleCheck,
    danger: CircleAlert,
  }

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
</script>

<div class="toasts" role="status" aria-live="polite">
  {#each toasts() as toast (toast.id)}
    {@const Icon = icons[toast.tone]}
    <div class="toast toast--{toast.tone}" transition:fly={{ y: 8, duration: reduced ? 0 : 200 }}>
      <Icon class="toast__icon" size={17} />
      <p class="toast__text">{toast.text}</p>
      <button
        class="toast__close"
        type="button"
        aria-label={t('common.close')}
        onclick={() => dismiss(toast.id)}
      >
        <X size={14} />
      </button>
    </div>
  {/each}
</div>

<style>
  .toasts {
    position: fixed;
    z-index: 95;
    right: 16px;
    bottom: 16px;
    display: flex;
    width: min(360px, calc(100% - 32px));
    flex-direction: column;
    gap: 8px;
    pointer-events: none;
  }

  .toast {
    display: flex;
    align-items: center;
    padding: 10px 12px;
    border: 1px solid hsl(var(--line));
    border-radius: var(--radius);
    backdrop-filter: blur(24px);
    background: hsl(var(--panel) / 92%);
    box-shadow: var(--shadow);
    color: hsl(var(--fg));
    gap: 10px;
    pointer-events: auto;
  }

  .toast :global(.toast__icon) {
    flex: 0 0 auto;
    color: hsl(var(--icon));
  }

  .toast--success :global(.toast__icon) {
    color: hsl(var(--success));
  }

  .toast--danger :global(.toast__icon) {
    color: hsl(var(--danger));
  }

  .toast__text {
    flex: 1;
    margin: 0;
    font-size: 0.88rem;
  }

  .toast__close {
    display: grid;
    width: 24px;
    height: 24px;
    flex: 0 0 auto;
    padding: 0;
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    color: hsl(var(--muted));
    place-items: center;
  }

  .toast__close:hover {
    background: hsl(var(--fg) / 8%);
  }
</style>
