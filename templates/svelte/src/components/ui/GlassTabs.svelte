<script lang="ts">
  // A segmented control whose selection travels as a glass lens: at rest the lens is a flat highlight under
  // the chosen option, it clears while it travels or is held and frosts back over where it lands. Drag it
  // across, click an option or use the arrow keys. Values from the liquid-glass kit (glass-tabs, glass-lens).
  import { onMount, untrack } from 'svelte'
  import { useGlassStage } from './GlassStage.svelte'
  import { type GlassTabsOption, TabsPart } from './shared/glass/parts/tabs'

  interface Props {
    options: readonly GlassTabsOption[]
    /** The chosen option's value; bind it to hold it in the page, or leave it out and the control holds it. */
    value?: string
    /** The option chosen at first, when the control holds it. */
    defaultValue?: string
    /** What the control is called for a screen reader. */
    label: string
    onchange?: (value: string) => void
  }

  let { options, value = $bindable(), defaultValue, label, onchange }: Props = $props()

  const stage = useGlassStage()
  let group = $state<HTMLDivElement | null>(null)
  const chosen = $derived(value ?? defaultValue ?? options[0]?.value ?? '')
  const index = $derived(
    Math.max(
      0,
      options.findIndex((option) => option.value === chosen),
    ),
  )
  // A plain object, never a reactive one: the stage moves it every frame.
  let part: TabsPart | null = null

  onMount(() => {
    if (group === null) return
    const made = new TabsPart(stage, group)
    made.sel = index
    made.onPick = (i) => {
      const picked = options[i]?.value
      if (picked === undefined) return
      value = picked
      onchange?.(picked)
    }
    part = made
    const remove = stage.add(made)
    return () => {
      remove()
      made.dispose()
      part = null
    }
  })

  $effect(() => {
    const i = index
    untrack(() => part?.select(i, false, true))
  })

  // New options: their labels answer the pointer again.
  $effect(() => {
    void options
    untrack(() => part?.bindOptions())
  })
</script>

<div
  bind:this={group}
  class="glass-tabs"
  role="radiogroup"
  aria-label={label}
  data-slot="glass-tabs"
  data-glass-skip=""
>
  {#each options as option, i (option.value)}
    <button
      type="button"
      class={['glass-tabs__option', { 'glass-tabs__option--chosen': i === index }]}
      role="radio"
      aria-checked={i === index}
      tabindex={i === index ? 0 : -1}
    >
      {option.label}
    </button>
  {/each}
</div>

<style>
  .glass-tabs {
    position: relative;
    z-index: 2;
    display: inline-flex;
    align-items: center;
    padding: 4px;
    border-radius: 999px;
    gap: 4px;
    touch-action: pan-y;
  }

  .glass-tabs__option {
    height: 40px;
    padding: 0 16px;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: hsl(var(--muted));
    cursor: pointer;
    font-size: 0.875rem;
    font-weight: 600;
    line-height: 1;
    outline: none;
    user-select: none;
  }

  .glass-tabs__option:focus-visible {
    outline: 2px solid hsl(var(--accent) / 70%);
    outline-offset: 2px;
  }

  /* On a ready stage the labels are painted under the lens; the one it rests on takes its colour from the glass. */
  :global([data-glass='ready']) .glass-tabs__option {
    color: transparent;
  }

  :global([data-glass='css']) .glass-tabs,
  :global([data-glass='wait']) .glass-tabs {
    background: hsl(var(--fg) / 5%);
  }

  :global([data-glass='css']) .glass-tabs__option--chosen,
  :global([data-glass='wait']) .glass-tabs__option--chosen {
    background: hsl(var(--bg));
    color: hsl(var(--fg));
  }
</style>
