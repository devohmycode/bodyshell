<script lang="ts">
  // An on/off switch. `label` names it for screen readers; show a visible label next to it.
  interface Props {
    checked: boolean
    label: string
    disabled?: boolean
    onchange?: (checked: boolean) => void
  }

  let { checked = $bindable(), label, disabled = false, onchange }: Props = $props()

  function toggle() {
    checked = !checked
    onchange?.(checked)
  }
</script>

<button
  class="switch"
  type="button"
  role="switch"
  aria-checked={checked}
  aria-label={label}
  {disabled}
  onclick={toggle}
>
  <span class="switch__thumb"></span>
</button>

<style>
  .switch {
    width: 38px;
    height: 22px;
    flex: 0 0 auto;
    padding: 2px;
    border: 0;
    border-radius: 999px;
    background: hsl(var(--line));
    transition: background 0.15s ease;
  }

  .switch[aria-checked="true"] {
    background: hsl(var(--accent));
  }

  .switch__thumb {
    display: block;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background: hsl(var(--on-colour));
    box-shadow: 0 1px 2px hsl(0 0% 0% / 35%);
    transition: transform 0.15s ease;
  }

  .switch[aria-checked="true"] .switch__thumb {
    transform: translateX(16px);
  }

  @media (prefers-reduced-motion: reduce) {
    .switch,
    .switch__thumb {
      transition: none;
    }
  }
</style>
