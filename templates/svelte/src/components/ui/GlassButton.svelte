<script lang="ts">
  // A button of liquid glass on a GlassStage: it swells under the pointer, grows when pressed, follows a held
  // pointer a little and swings back. It flashes where it was pressed and keeps a soft light there while
  // held. Two glass buttons pulled together melt into one body, and a little of their light crosses over.
  // Any attribute of a <button> passes through (onclick, aria-label, disabled…).
  import { onMount, type Snippet } from 'svelte'
  import type { HTMLButtonAttributes } from 'svelte/elements'
  import { useGlassStage } from './GlassStage.svelte'
  import { ButtonPart } from './shared/glass/parts/button'

  interface Props extends HTMLButtonAttributes {
    /** Whether the glass follows a held pointer a little and swings back when let go (on by default). */
    pull?: boolean
    /** How much of the stage's tint covers the glass, 0 to 1 (the stage's lens setting by default; 0.6 reads well over any backdrop). */
    cover?: number
    /** The label: a GlassSwap changes it letter by letter. */
    children?: Snippet
  }

  let { pull = true, cover, type = 'button', class: className, children, ...rest }: Props = $props()

  const stage = useGlassStage()
  let element = $state<HTMLButtonElement | null>(null)
  // A plain object, never a reactive one: the stage moves it every frame.
  let part: ButtonPart | null = null

  onMount(() => {
    if (element === null) return
    const made = new ButtonPart(stage, element)
    made.pull = pull
    made.cover = cover
    part = made
    const remove = stage.add(made)
    return () => {
      remove()
      made.dispose()
      part = null
    }
  })

  $effect(() => {
    const now = pull
    if (part) part.pull = now
  })

  $effect(() => {
    const now = cover
    if (part) part.cover = now
    stage.mark()
  })
</script>

<button
  {...rest}
  bind:this={element}
  class={['glass-button', className]}
  {type}
  data-slot="glass-button"
  data-glass-skip=""
>
  {@render children?.()}
</button>

<style>
  .glass-button {
    position: relative;
    z-index: 2;
    display: inline-flex;
    min-width: 56px;
    height: 56px;
    align-items: center;
    justify-content: center;
    padding: 0 28px;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: hsl(var(--fg));
    cursor: grab;
    font-size: 1.125rem;
    font-weight: 600;
    gap: 8px;
    line-height: 1;
    outline: none;
    text-shadow: 0 1px 0 hsl(var(--bg) / 45%);
    touch-action: none;
    transform-origin: center;
    user-select: none;
    white-space: nowrap;
    will-change: transform;
  }

  .glass-button:active {
    cursor: grabbing;
  }

  .glass-button:focus-visible {
    outline: 2px solid hsl(var(--accent) / 70%);
    outline-offset: 6px;
  }

  .glass-button:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }

  .glass-button :global(svg) {
    width: 24px;
    height: 24px;
    flex-shrink: 0;
  }

  /* Before the first picture, and without WebGL2: a pane of CSS glass. */
  :global([data-glass='wait']) .glass-button {
    background: hsl(var(--bg) / 55%);
  }

  :global([data-glass='css']) .glass-button {
    border: 1px solid hsl(var(--bg) / 70%);
    backdrop-filter: blur(6px) saturate(1.5);
    background: hsl(var(--bg) / 30%);
    box-shadow:
      0 10px 15px -3px hsl(0 0% 0% / 10%),
      0 4px 6px -4px hsl(0 0% 0% / 10%);
  }
</style>
