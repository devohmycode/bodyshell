<script lang="ts">
  // A button that stays pressed or not, like Bold in a text toolbar. `label` names it when it holds an icon
  // alone; Space or Enter presses it.
  import { Toggle } from 'bits-ui'
  import type { Snippet } from 'svelte'

  interface Props {
    /** Whether the button is pressed. */
    checked: boolean
    /** Names the button when it holds an icon alone. */
    label?: string
    size?: 'sm' | 'md' | 'icon'
    disabled?: boolean
    children?: Snippet
    onchange?: (checked: boolean) => void
  }

  let {
    checked = $bindable(),
    label,
    size = 'md',
    disabled = false,
    children,
    onchange,
  }: Props = $props()
</script>

<Toggle.Root
  pressed={checked}
  onPressedChange={(pressed) => {
    checked = pressed
    onchange?.(pressed)
  }}
  class="toggle toggle--{size}"
  aria-label={label}
  {disabled}
>
  {@render children?.()}
</Toggle.Root>

<style>
  /* Global: the button is drawn by bits-ui, outside this component's scope. */
  :global(.toggle) {
    display: inline-flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: center;
    border: 1px solid hsl(var(--line));
    border-radius: var(--radius);
    background: hsl(var(--input) / 70%);
    color: hsl(var(--fg));
    font-size: 0.88rem;
    font-weight: 500;
    gap: 8px;
    transition:
      background 0.15s ease-out,
      border-color 0.15s ease-out;
    white-space: nowrap;
  }

  :global(.toggle--md) {
    height: 34px;
    padding: 0 14px;
  }

  :global(.toggle--sm) {
    height: 28px;
    padding: 0 10px;
    border-radius: var(--radius-sm);
    font-size: 0.8rem;
    gap: 6px;
  }

  :global(.toggle--icon) {
    width: 32px;
    height: 32px;
    padding: 0;
  }

  :global(.toggle:hover:not(:disabled)) {
    background: hsl(var(--panel) / 90%);
  }

  /* Pressed: the accent tints the button and rings it, so that the state does
     not rest on a tint alone. */
  :global(.toggle[data-state='on']) {
    border-color: hsl(var(--accent));
    background: hsl(var(--accent) / 24%);
    box-shadow: inset 0 0 0 1px hsl(var(--accent));
  }
</style>
