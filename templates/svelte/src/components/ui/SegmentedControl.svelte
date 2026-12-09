<script lang="ts">
  // A row of exclusive choices in a tray, the one chosen raised in it (Grid, List, Columns). Arrow keys move
  // between the choices and pick them.
  import { RadioGroup } from 'bits-ui'

  interface Props {
    value: string
    options: { value: string; label: string }[]
    label: string
    onchange?: (value: string) => void
  }

  let { value = $bindable(), options, label, onchange }: Props = $props()
</script>

<RadioGroup.Root
  {value}
  onValueChange={(next) => {
    value = next
    onchange?.(next)
  }}
  class="segmented"
  orientation="horizontal"
  aria-label={label}
>
  {#each options as option (option.value)}
    <RadioGroup.Item class="segmented__item" value={option.value}>
      {option.label}
    </RadioGroup.Item>
  {/each}
</RadioGroup.Root>

<style>
  /* Global: the tray and its choices are drawn by bits-ui, outside this component's scope. */
  :global(.segmented) {
    display: inline-flex;
    padding: 3px;
    border-radius: 9px;
    background: hsl(var(--bg-deep));
    gap: 2px;
  }

  :global(.segmented__item) {
    padding: 6px 12px;
    border: 0;
    border-radius: 7px;
    background: transparent;
    color: hsl(var(--muted));
    font-size: 0.8rem;
    transition:
      background 0.15s ease-out,
      color 0.15s ease-out;
  }

  :global(.segmented__item:hover) {
    color: hsl(var(--fg));
  }

  :global(.segmented__item[data-state='checked']) {
    background: hsl(var(--panel));
    color: hsl(var(--fg));
  }
</style>
