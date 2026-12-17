<script lang="ts">
  // A one-time code typed into a row of boxes, one character each; the caret moves on by itself, a pasted code
  // fills every box, and `oncomplete` hears the code once every box is filled.
  import { PinInput, REGEXP_ONLY_DIGITS } from 'bits-ui'

  interface Props {
    /** The characters typed so far, as one string. */
    value: string
    label: string
    length?: number
    /** Accepts digits only. */
    numeric?: boolean
    /** Hides what is typed, like a password. */
    mask?: boolean
    disabled?: boolean
    onchange?: (value: string) => void
    /** Every box is filled. */
    oncomplete?: (value: string) => void
  }

  let {
    value = $bindable(),
    label,
    length = 6,
    numeric = true,
    mask = false,
    disabled = false,
    onchange,
    oncomplete,
  }: Props = $props()
</script>

<PinInput.Root
  class={['pin', disabled && 'pin--disabled']}
  {value}
  onValueChange={(next) => {
    value = next
    onchange?.(next)
  }}
  onComplete={(code: string) => oncomplete?.(code)}
  maxlength={length}
  pattern={numeric ? REGEXP_ONLY_DIGITS : undefined}
  inputmode={numeric ? 'numeric' : 'text'}
  {disabled}
  aria-label={label}
>
  {#snippet children({ cells })}
    {#each cells as cell, index (index)}
      <PinInput.Cell class="pin__cell" {cell}>
        {#if cell.char !== null && cell.char !== undefined}
          {mask ? '•' : cell.char}
        {:else if cell.hasFakeCaret}
          <span class="pin__caret"></span>
        {:else}
          <span class="pin__placeholder" aria-hidden="true">○</span>
        {/if}
      </PinInput.Cell>
    {/each}
  {/snippet}
</PinInput.Root>

<style>
  /* Global: the boxes are drawn by bits-ui, outside this component's scope. They are pictures of one hidden
     field laid over them, which takes the typing and the focus. */
  :global(.pin) {
    display: inline-flex;
    min-width: 0;
    max-width: 100%;
    gap: 6px;
  }

  :global(.pin__cell) {
    display: grid;
    min-width: 0;
    width: 36px;
    height: 40px;
    border: 1px solid hsl(var(--line));
    border-radius: var(--radius);
    background: hsl(var(--input) / 70%);
    color: hsl(var(--fg));
    font-size: 1rem;
    font-variant-numeric: tabular-nums;
    place-items: center;
    transition: border-color 0.15s ease-out;
  }

  /* The box the caret is in, while the field has the focus. */
  :global(.pin__cell[data-active]) {
    border-color: hsl(var(--accent));
    outline: 2px solid hsl(var(--accent) / 35%);
    outline-offset: 1px;
  }

  :global(.pin--disabled .pin__cell) {
    opacity: 0.5;
  }

  .pin__placeholder {
    color: hsl(var(--muted) / 55%);
  }

  .pin__caret {
    width: 1px;
    height: 1.1em;
    background: hsl(var(--fg));
    animation: pin-caret 1s steps(1) infinite;
  }

  @keyframes pin-caret {
    50% {
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .pin__caret {
      animation: none;
    }
  }
</style>
