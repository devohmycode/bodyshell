<script lang="ts" module>
  /** One choice of a GlassSelect. */
  export interface GlassSelectOption {
    readonly value: string
    readonly label: string
    readonly disabled?: boolean
  }
</script>

<script lang="ts">
  // A select of liquid glass on a GlassStage: its list swells out of its button as one body of glass, held by a
  // neck that stretches and snaps; closing plays the same motion backwards. From the keys it opens and closes
  // at once: arrows, Home, End, a letter, Enter or Space to choose, Escape to close. Values from the
  // liquid-glass kit (glass-select.tsx and glass-popup.tsx).
  import { ChevronDown } from '@lucide/svelte'
  import { onMount } from 'svelte'
  import { useGlassStage } from './GlassStage.svelte'
  import { SelectPart } from './shared/glass/parts/select'

  interface Props {
    /** The select's name, shown above it. */
    label: string
    /** What the button says while nothing is chosen. */
    placeholder?: string
    options: readonly GlassSelectOption[]
    /** The value chosen; bind it to hold it in the page, or leave it out and the select holds it. */
    value?: string
    /** The value chosen at first, when the select holds it. */
    defaultValue?: string
    onchange?: (value: string) => void
  }

  let { label, placeholder, options, value = $bindable(), defaultValue, onchange }: Props = $props()

  const stage = useGlassStage()
  let root = $state<HTMLDivElement | null>(null)
  let trigger = $state<HTMLButtonElement | null>(null)
  let wrap = $state<HTMLSpanElement | null>(null)
  let shadow = $state<HTMLSpanElement | null>(null)
  let panel = $state<HTMLDivElement | null>(null)
  let list = $state<HTMLDivElement | null>(null)
  const chosen = $derived(value ?? defaultValue)
  const selected = $derived(options.find((option) => option.value === chosen))
  const id = $props.id()

  onMount(() => {
    if (!root || !trigger || !wrap || !panel || !list) return
    const made = new SelectPart(stage, { root, trigger, wrap, panel, list, shadow })
    made.onChoose = (next) => {
      value = next
      onchange?.(next)
    }
    const remove = stage.add(made)
    return () => {
      remove()
      made.dispose()
    }
  })
</script>

<div bind:this={root} class="glass-select" data-slot="glass-select" data-glass-skip="">
  <span id="{id}-label" class="glass-select__label">{label}</span>
  <span bind:this={wrap} class="glass-select__wrap">
    <button
      bind:this={trigger}
      type="button"
      class="glass-select__trigger"
      role="combobox"
      aria-haspopup="listbox"
      aria-expanded="false"
      aria-controls="{id}-list"
      aria-labelledby="{id}-label {id}-value"
    >
      <span id="{id}-value" class={{ 'glass-select__placeholder': !selected }}
        >{selected ? selected.label : placeholder}</span
      >
      <ChevronDown class="glass-select__chevron" aria-hidden="true" />
    </button>
  </span>
  <span bind:this={shadow} class="glass-select__shadow" aria-hidden="true"></span>
  <div id="{id}-list" bind:this={panel} class="glass-select__panel" hidden>
    <div bind:this={list} class="glass-select__list" role="listbox" aria-labelledby="{id}-label">
      {#each options as option, index (option.value)}
        <div
          class="glass-select__option"
          role="option"
          tabindex="-1"
          data-value={option.value}
          aria-selected={option.value === chosen}
          aria-disabled={option.disabled ? true : undefined}
          style:--i={index}
        >
          {option.label}
        </div>
      {/each}
    </div>
  </div>
</div>

<style>
  .glass-select {
    position: relative;
    z-index: 2;
    display: flex;
    width: min(256px, 100% - 32px);
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
  }

  .glass-select__label {
    padding: 0 4px;
    color: hsl(var(--fg));
    font-size: 0.875rem;
    font-weight: 500;
    line-height: 1.25;
  }

  .glass-select__wrap {
    display: block;
  }

  .glass-select__trigger {
    display: flex;
    width: 100%;
    height: 48px;
    align-items: center;
    justify-content: space-between;
    padding: 0 16px 0 20px;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: hsl(var(--fg));
    cursor: pointer;
    font-size: 15px;
    font-weight: 500;
    gap: 8px;
    line-height: 1;
    outline: none;
    touch-action: none;
    transform-origin: center;
    white-space: nowrap;
  }

  .glass-select__trigger:focus-visible {
    outline: 2px solid hsl(var(--accent) / 70%);
    outline-offset: 2px;
  }

  :global([data-glass='css']) .glass-select__trigger {
    background: hsl(var(--bg) / 60%);
    box-shadow: 0 0 0 1px hsl(var(--fg) / 10%);
  }

  :global([data-glass='wait']) .glass-select__trigger {
    background: hsl(var(--bg) / 60%);
  }

  .glass-select__placeholder,
  .glass-select__trigger :global(.glass-select__chevron) {
    color: hsl(var(--muted));
  }

  .glass-select__trigger :global(.glass-select__chevron) {
    width: 16px;
    height: 16px;
    flex-shrink: 0;
  }

  /* A box that follows the list's glass and casts its shadow. */
  .glass-select__shadow {
    position: absolute;
    top: 0;
    left: 0;
    box-shadow:
      0 20px 48px hsl(0 0% 0% / 10.5%),
      0 3px 10px hsl(0 0% 0% / 4.5%);
    opacity: 0;
    pointer-events: none;
  }

  .glass-select__panel {
    position: absolute;
    z-index: 2;
    top: calc(100% + 12px);
    right: 0;
    left: 0;
    color: hsl(var(--fg));
    font-size: 15px;
    font-weight: 500;
    line-height: 1.25;
  }

  .glass-select__panel[hidden] {
    display: none;
  }

  :global([data-glass='css']) .glass-select__panel {
    border: 1px solid hsl(var(--line));
    border-radius: 24px;
    backdrop-filter: blur(16px);
    background: hsl(var(--bg) / 85%);
  }

  .glass-select__list {
    display: flex;
    flex-direction: column;
    padding: 6px;
  }

  /* The items come in one after the other once the list is nearly out. */
  .glass-select__option {
    display: flex;
    height: 40px;
    align-items: center;
    padding: 0 14px;
    border-radius: 16px;
    cursor: pointer;
    opacity: 0;
    outline: none;
    transition:
      opacity 70ms cubic-bezier(0.4, 0, 0.2, 1),
      translate 70ms cubic-bezier(0.4, 0, 0.2, 1);
    translate: 0 6px;
    white-space: nowrap;
  }

  .glass-select__option:focus-visible {
    outline: 2px solid hsl(var(--accent) / 70%);
    outline-offset: 2px;
  }

  .glass-select__option[aria-disabled='true'] {
    cursor: default;
  }

  .glass-select__option[aria-selected='true'] {
    font-weight: 600;
  }

  .glass-select__option:global([data-highlighted]) {
    background: hsl(var(--fg) / 8%);
  }

  .glass-select__panel:global([data-items-in]) .glass-select__option {
    opacity: 1;
    transition-delay: calc(var(--i) * 60ms);
    transition-duration: 220ms;
    transition-timing-function: ease-out;
    translate: 0 0;
  }

  .glass-select__panel:global([data-items-in]) .glass-select__option[aria-disabled='true'],
  :global([data-glass='css']) .glass-select__option[aria-disabled='true'] {
    opacity: 0.4;
  }

  :global([data-glass='css']) .glass-select__option {
    opacity: 1;
    translate: 0 0;
  }

  @media (prefers-reduced-motion: reduce) {
    .glass-select__option {
      transition: none;
    }
  }
</style>
