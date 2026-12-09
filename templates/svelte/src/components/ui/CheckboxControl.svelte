<script lang="ts">
  // A checkbox with its label to the right; a click on the label or Space ticks it.
  import { Check } from '@lucide/svelte'
  import { Checkbox } from 'bits-ui'

  interface Props {
    checked: boolean
    label: string
    disabled?: boolean
    onchange?: (checked: boolean) => void
  }

  let { checked = $bindable(), label, disabled = false, onchange }: Props = $props()

  const id = $props.id()
</script>

<div class="checkbox">
  <Checkbox.Root
    {id}
    {checked}
    onCheckedChange={(next) => {
      checked = next
      onchange?.(next)
    }}
    class="checkbox__box"
    {disabled}
  >
    {#snippet children({ checked: ticked })}
      {#if ticked}
        <span class="checkbox__mark">
          <Check size={13} strokeWidth={3} />
        </span>
      {/if}
    {/snippet}
  </Checkbox.Root>
  <label class="checkbox__label" for={id}>{label}</label>
</div>

<style>
  .checkbox {
    display: inline-flex;
    align-items: center;
    gap: 10px;
  }

  /* Global: the box is drawn by bits-ui, outside this component's scope. */
  :global(.checkbox__box) {
    display: grid;
    width: 18px;
    height: 18px;
    flex: 0 0 auto;
    padding: 0;
    border: 1px solid hsl(var(--muted) / 60%);
    border-radius: 5px;
    background: hsl(var(--input) / 70%);
    place-items: center;
    transition:
      background 0.15s ease-out,
      border-color 0.15s ease-out;
  }

  :global(.checkbox__box[data-state='checked']) {
    border-color: hsl(var(--accent));
    background: hsl(var(--accent));
  }

  .checkbox__mark {
    display: grid;
    color: hsl(var(--accent-fg));
    place-items: center;
  }

  .checkbox__label {
    color: hsl(var(--fg));
    font-size: 0.9rem;
  }
</style>
