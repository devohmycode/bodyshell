<script lang="ts">
  // A small glass badge whose word flows through the lens, looping leftwards with a dot between each pass.
  // It lies in what the stage shows (not over it): under its glass, the badge colour over the picture, then
  // the word. Pointing at its parent speeds the word up. Values from the liquid-glass kit (glass-badge.tsx).
  import { onMount } from 'svelte'
  import type { HTMLAttributes } from 'svelte/elements'
  import { useGlassStage } from './GlassStage.svelte'
  import { BadgePart } from './shared/glass/parts/badge'

  interface Props extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
    /** The word. */
    text: string
    /** The badge's colour: a theme token by default (`hsl(var(--accent))`). */
    color?: string
    /** The word's colour (`hsl(var(--accent-fg))` by default). */
    ink?: string
    /** The dot's colour, the word's by default. */
    dot?: string
    /** How much of the badge colour covers the picture under the glass, 0 to 1. */
    tint?: number
    /** Words a second the word flows by; 0 holds it still. */
    speed?: number
  }

  let {
    text,
    color = 'hsl(var(--accent))',
    ink = 'hsl(var(--accent-fg))',
    dot,
    tint = 0.82,
    speed = 0.4,
    class: className,
    ...rest
  }: Props = $props()

  const stage = useGlassStage()
  let element = $state<HTMLSpanElement | null>(null)
  // A plain object, never a reactive one: the stage moves it every frame.
  let part: BadgePart | null = null

  onMount(() => {
    if (element === null) return
    const made = new BadgePart(stage, element)
    part = made
    const remove = stage.add(made)
    return () => {
      remove()
      made.dispose()
      part = null
    }
  })

  $effect(() => {
    const look = { text, color, ink, dot: dot ?? ink, tint, speed }
    if (part) part.look = look
    stage.repaint = true
    stage.mark()
  })
</script>

<span
  {...rest}
  bind:this={element}
  class={['glass-badge', className]}
  data-slot="glass-badge"
  style:background={color}
  style:color={ink}
>
  <span class="glass-badge__word" aria-hidden="true">{text}</span><span class="glass-badge__text"
    >{text}</span
  >
</span>

<style>
  .glass-badge {
    display: grid;
    overflow: hidden;
    width: 64px;
    height: 22px;
    border-radius: 999px;
    font-size: 0.75rem;
    font-weight: 600;
    line-height: 1rem;
    place-items: center;
  }

  /* On a ready stage the word is painted under the glass. */
  :global([data-glass='ready']) .glass-badge__word {
    visibility: hidden;
  }

  /* Read by a screen reader, not shown. */
  .glass-badge__text {
    position: absolute;
    overflow: hidden;
    width: 1px;
    height: 1px;
    padding: 0;
    border: 0;
    margin: -1px;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
