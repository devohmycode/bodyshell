<script lang="ts" module>
  export interface RadioOption {
    value: string
    label: string
    description?: string
    disabled?: boolean
  }
</script>

<script lang="ts">
  // A list of radio buttons, each with its label and an optional line of description under it. Arrow keys
  // move between the choices and pick them.
  import { RadioGroup } from 'bits-ui'

  interface Props {
    value: string
    options: RadioOption[]
    label: string
    orientation?: 'vertical' | 'horizontal'
    disabled?: boolean
    onchange?: (value: string) => void
  }

  let {
    value = $bindable(),
    options,
    label,
    orientation = 'vertical',
    disabled = false,
    onchange,
  }: Props = $props()

  const id = $props.id()
</script>

<RadioGroup.Root
  {value}
  onValueChange={(next) => {
    value = next
    onchange?.(next)
  }}
  class="radio"
  {orientation}
  {disabled}
  aria-label={label}
>
  {#each options as option, index (option.value)}
    <div class="radio__option">
      <RadioGroup.Item
        id="{id}-{index}"
        class="radio__button"
        value={option.value}
        disabled={option.disabled}
        aria-describedby={option.description ? `${id}-${index}-note` : undefined}
      >
        {#snippet children({ checked })}
          {#if checked}
            <span class="radio__dot"></span>
          {/if}
        {/snippet}
      </RadioGroup.Item>
      <div class="radio__text">
        <label class="radio__label" for="{id}-{index}">{option.label}</label>
        {#if option.description}
          <span id="{id}-{index}-note" class="radio__description">{option.description}</span>
        {/if}
      </div>
    </div>
  {/each}
</RadioGroup.Root>

<style>
  /* Global: the group and its buttons are drawn by bits-ui, outside this component's scope. */
  :global(.radio) {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  :global(.radio[data-orientation='horizontal']) {
    flex-flow: row wrap;
    gap: 10px 20px;
  }

  .radio__option {
    display: flex;
    align-items: flex-start;
    gap: 10px;
  }

  :global(.radio__button) {
    display: grid;
    width: 18px;
    height: 18px;
    flex: 0 0 auto;
    padding: 0;
    border: 1px solid hsl(var(--muted) / 60%);
    margin-top: 1px;
    border-radius: 50%;
    background: hsl(var(--input) / 70%);
    place-items: center;
    transition: border-color 0.15s ease-out;
  }

  :global(.radio__button[data-state='checked']) {
    border-color: hsl(var(--accent));
  }

  .radio__dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: hsl(var(--accent));
  }

  .radio__text {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .radio__label {
    color: hsl(var(--fg));
    font-size: 0.9rem;
  }

  .radio__description {
    color: hsl(var(--muted));
    font-size: 0.8rem;
  }
</style>
