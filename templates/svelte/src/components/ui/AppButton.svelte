<script lang="ts">
  // A button in four looks (primary, outline, ghost, danger) and three sizes; any attribute of a <button>
  // passes through (onclick, disabled, aria-label…).
  import type { Snippet } from 'svelte'
  import type { HTMLButtonAttributes } from 'svelte/elements'

  interface Props extends HTMLButtonAttributes {
    variant?: 'primary' | 'outline' | 'ghost' | 'danger'
    size?: 'sm' | 'md' | 'icon'
    children?: Snippet
  }

  let {
    variant = 'outline',
    size = 'md',
    type = 'button',
    class: extra,
    children,
    ...rest
  }: Props = $props()
</script>

<button class={['btn', `btn--${variant}`, `btn--${size}`, extra]} {type} {...rest}>
  {@render children?.()}
</button>

<style>
  .btn {
    display: inline-flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: center;
    border: 1px solid transparent;
    border-radius: var(--control-radius, var(--radius));
    font-size: 0.88rem;
    font-weight: 500;
    gap: 8px;
    transition:
      background 0.15s ease-out,
      border-color 0.15s ease-out;
    white-space: nowrap;
  }

  .btn--md {
    height: 34px;
    padding: 0 14px;
  }

  .btn--sm {
    height: 28px;
    padding: 0 10px;
    border-radius: var(--control-radius, var(--radius-sm));
    font-size: 0.8rem;
    gap: 6px;
  }

  .btn--icon {
    width: 32px;
    height: 32px;
    padding: 0;
  }

  .btn--primary {
    background: hsl(var(--accent));
    color: hsl(var(--accent-fg));
  }

  .btn--primary:hover:not(:disabled) {
    background: hsl(var(--accent) / 85%);
  }

  .btn--outline {
    border-color: hsl(var(--line));
    background: hsl(var(--input) / 70%);
    color: hsl(var(--fg));
  }

  .btn--outline:hover:not(:disabled) {
    background: hsl(var(--panel) / 90%);
  }

  .btn--ghost {
    background: transparent;
    color: hsl(var(--fg));
  }

  .btn--ghost:hover:not(:disabled) {
    background: hsl(var(--fg) / 8%);
  }

  .btn--danger {
    border-color: hsl(var(--danger) / 35%);
    background: hsl(var(--danger) / 14%);
    color: hsl(var(--danger));
  }

  .btn--danger:hover:not(:disabled) {
    background: hsl(var(--danger) / 22%);
  }
</style>
