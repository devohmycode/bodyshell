<script lang="ts">
  // A button of a GlassButtonGroup: an icon that opens into its word while pointed at or focused from the
  // keyboard (`reveal`), or stays open while the stage is wide enough (`keep`). The body's glass follows.
  // Any attribute of a <button> passes through (onclick, disabled…).
  import type { Snippet } from 'svelte'
  import type { HTMLButtonAttributes } from 'svelte/elements'
  import { useGlassGroup } from './GlassButtonGroup.svelte'

  interface Props extends Omit<HTMLButtonAttributes, 'children'> {
    /** Its name, and the word it opens into when `reveal` is set. */
    label: string
    /** Opens into its word while pointed at or focused from the keyboard. */
    reveal?: boolean
    /** Stays open while the stage is wide enough. */
    keep?: boolean
    /** The item's icon. */
    icon?: Snippet
  }

  let { label, reveal = false, keep = false, icon, ...rest }: Props = $props()

  const group = useGlassGroup()
  let pointed = $state(false)
  let word = $state<HTMLSpanElement | null>(null)
  let later = 0
  const open = $derived(reveal && (pointed || (keep && group.keep)))

  // An icon opens into its word and back in 320 ms; the body's glass follows its new size.
  $effect(() => {
    void label
    const element = word
    if (!element) return
    element.style.width = open
      ? `${(element.firstElementChild as HTMLElement | null)?.offsetWidth ?? 0}px`
      : '0px'
    group.follow()
  })

  $effect(() => () => clearTimeout(later))

  function onEnter() {
    clearTimeout(later)
    pointed = true
  }

  function onLeave(event: PointerEvent) {
    clearTimeout(later)
    if (event.pointerType === 'touch') {
      later = window.setTimeout(() => {
        pointed = false
      }, 1200)
    } else pointed = false
  }

  function onFocus(event: FocusEvent) {
    if ((event.currentTarget as HTMLElement).matches(':focus-visible')) pointed = true
  }
</script>

<button
  {...rest}
  type="button"
  class="glass-item"
  aria-label={label}
  data-glass-item=""
  data-open={open ? '' : undefined}
  onpointerenter={onEnter}
  onpointerleave={onLeave}
  onfocus={onFocus}
  onblur={() => (pointed = false)}
>
  {@render icon?.()}
  {#if reveal}
    <span bind:this={word} class="glass-item__word" aria-hidden={!open}>
      <span class="glass-item__label">{label}</span>
    </span>
  {/if}
</button>

<style>
  .glass-item {
    display: inline-flex;
    min-width: 32px;
    height: 32px;
    align-items: center;
    justify-content: center;
    padding: 0;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: inherit;
    cursor: pointer;
    font-size: 0.875rem;
    font-weight: 600;
    line-height: 1;
    outline: none;
    transition: padding 320ms cubic-bezier(0.4, 0, 0.6, 1);
    white-space: nowrap;
  }

  .glass-item:focus-visible {
    outline: 2px solid hsl(var(--accent) / 70%);
    outline-offset: 2px;
  }

  .glass-item[data-open] {
    padding: 0 14px;
  }

  .glass-item :global(svg) {
    width: 16px;
    height: 16px;
    flex-shrink: 0;
  }

  .glass-item__word {
    display: inline-block;
    width: 0;
    overflow: hidden;
    opacity: 0;
    transition:
      width 320ms cubic-bezier(0.4, 0, 0.6, 1),
      opacity 320ms cubic-bezier(0.4, 0, 0.6, 1);
  }

  .glass-item[data-open] .glass-item__word {
    opacity: 1;
  }

  .glass-item__label {
    display: inline-block;
    padding-left: 8px;
  }

  @media (prefers-reduced-motion: reduce) {
    .glass-item,
    .glass-item__word {
      transition: none;
    }
  }
</style>
