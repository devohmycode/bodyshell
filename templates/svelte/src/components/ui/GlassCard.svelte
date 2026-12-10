<script lang="ts">
  // A card of frosted liquid glass that content sits on: it blurs, saturates and tints what lies behind it,
  // and its rim pulls the picture towards the centre. It has no light of its own but where it is pressed.
  // Values from the liquid-glass kit (glass-card.tsx). Any attribute of a <div> passes through (role, aria-label…).
  import { onMount, type Snippet } from 'svelte'
  import type { HTMLAttributes } from 'svelte/elements'
  import { useGlassStage } from './GlassStage.svelte'
  import { CardPart } from './shared/glass/parts/card'

  interface Props extends HTMLAttributes<HTMLDivElement> {
    /** The corner radius in pixels, for the card and its glass. */
    radius?: number
    /** What sits on the card. */
    children?: Snippet
  }

  let { radius = 28, class: className, children, ...rest }: Props = $props()

  const stage = useGlassStage()
  let element = $state<HTMLDivElement | null>(null)
  // A plain object, never a reactive one: the stage moves it every frame.
  let part: CardPart | null = null

  onMount(() => {
    if (element === null) return
    const made = new CardPart(stage, element)
    made.radius = radius
    part = made
    const remove = stage.add(made)
    return () => {
      remove()
      made.dispose()
      part = null
    }
  })

  $effect(() => {
    const now = radius
    if (part) part.radius = now
    stage.mark()
  })
</script>

<div
  {...rest}
  bind:this={element}
  class={['glass-card', className]}
  data-slot="glass-card"
  data-glass-skip=""
  style:border-radius="{radius}px"
>
  {@render children?.()}
</div>

<style>
  .glass-card {
    position: relative;
    z-index: 2;
    display: flex;
    flex-direction: column;
    box-shadow:
      0 16.5px 36px hsl(0 0% 0% / 8%),
      0 26.4px 55.9px hsl(0 0% 0% / 8%);
    color: hsl(var(--fg));
    user-select: none;
  }

  /* Before the first picture, and without WebGL2: a pane of CSS glass. */
  :global([data-glass='css']) .glass-card,
  :global([data-glass='wait']) .glass-card {
    backdrop-filter: blur(3px) saturate(1.5);
    background: hsl(var(--bg) / 85%);
  }
</style>
