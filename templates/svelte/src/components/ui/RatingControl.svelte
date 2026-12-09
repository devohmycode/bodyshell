<script lang="ts">
  // A rating out of a few stars. A click or the arrow keys pick the rating, Home and End go to none and to all,
  // a digit key jumps to that rating; with `clearable`, choosing the current rating again clears it.
  import { Star } from '@lucide/svelte'
  import { RatingGroup } from 'bits-ui'
  import { t } from '@/i18n/index.svelte'

  interface Props {
    value: number
    label: string
    /** How many stars there are. */
    max?: number
    /** Choosing the current rating again clears it. */
    clearable?: boolean
    disabled?: boolean
    onchange?: (value: number) => void
  }

  let {
    value = $bindable(),
    label,
    max = 5,
    clearable = false,
    disabled = false,
    onchange,
  }: Props = $props()

  let root = $state<HTMLElement | null>(null)

  function set(next: number) {
    if (next === value) return
    value = next
    onchange?.(next)
  }

  // Runs before the primitive's own click. A click on the current rating keeps it, or clears it when
  // `clearable` (the primitive would only clear it from the first star).
  function onStarClick(event: MouseEvent, index: number) {
    if (disabled || index + 1 !== value) return
    event.preventDefault()
    if (clearable) set(0)
    root?.focus()
  }
</script>

<RatingGroup.Root
  bind:ref={root}
  {value}
  onValueChange={set}
  class="rating"
  {max}
  {disabled}
  aria-label={label}
  aria-valuetext={(step, total) => t('controls.rating.value', { step, max: total })}
>
  {#snippet children({ items })}
    {#each items as item (item.index)}
      <RatingGroup.Item
        class="rating__star"
        index={item.index}
        onclick={(event) => onStarClick(event, item.index)}
      >
        <Star size={20} aria-hidden="true" />
      </RatingGroup.Item>
    {/each}
  {/snippet}
</RatingGroup.Root>

<style>
  /* Global: the stars are drawn by bits-ui, outside this component's scope. */
  :global(.rating) {
    display: inline-flex;
    align-items: center;
    border-radius: var(--radius-sm);
    gap: 2px;
  }

  /* The whole rating takes the focus (the stars are not buttons): it rings like a button. */
  :global(.rating:focus-visible) {
    outline: 2px solid hsl(var(--accent) / 70%);
    outline-offset: 2px;
  }

  :global(.rating .rating__star) {
    display: inline-flex;
    padding: 2px;
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    color: hsl(var(--muted) / 70%);
    cursor: pointer;
    transition: color 0.12s ease-out;
  }

  :global(.rating .rating__star[data-state='active']) {
    color: hsl(var(--warning));
  }

  :global(.rating .rating__star[data-state='active'] svg) {
    fill: currentcolor;
  }

  :global(.rating[data-disabled] .rating__star) {
    cursor: default;
    opacity: 0.5;
  }
</style>
