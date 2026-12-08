<script lang="ts">
  // A label that changes as the liquid-glass kit's GlassSwap does: text comes in letter by letter, an icon
  // rises in as one piece. Each letter comes out of a blur and the dark, an icon out of a soft blur. Nothing
  // plays for what is there from the start; under reduced motion the new label fades in.
  import { type Snippet, untrack } from 'svelte'
  import type { Attachment } from 'svelte/attachments'
  import type { HTMLAttributes } from 'svelte/elements'
  import { useGlassConfig } from './GlassStage.svelte'
  import { enterLabel, type SwapTempo } from './shared/glass/motion'

  interface Props extends HTMLAttributes<HTMLSpanElement> {
    /** The label as text: it comes in letter by letter. Leave it out to give anything else as children. */
    text?: string
    /** What tells one label from the next when it is not text (an icon's name). */
    swapKey?: string
    /** The tempo of the change: the GlassConfig's around, else default; quick plays it in 250 ms. */
    tempo?: SwapTempo
    /** Text rises in as one piece too, as an icon does. */
    whole?: boolean
    /** The label when it is not text: an icon, for instance, rises in as one piece. */
    children?: Snippet
  }

  let { text, swapKey, tempo, whole = false, class: className, children, ...rest }: Props = $props()

  const config = useGlassConfig()
  const key = $derived(swapKey ?? text ?? '')
  const pace = $derived(tempo ?? config.tempo ?? 'default')
  const letters = $derived(whole || text === undefined ? null : Array.from(text))
  let shown: string | null = null

  // A new key makes a new element (see the key block below), which plays its entrance once it is on the page.
  const enter: Attachment<HTMLSpanElement> = (element) => {
    untrack(() => {
      const before = shown
      shown = key
      if (before !== null && before !== key) enterLabel(element, pace)
    })
  }
</script>

{#key key}
  <span {...rest} class={['glass-swap', className]} data-slot="glass-swap" {@attach enter}>
    {#if letters !== null}
      <span aria-hidden="true">
        {#each letters as letter, index (index)}
          <span class="glass-swap__letter" data-glass-letter="">{letter}</span>
        {/each}
      </span><span class="glass-swap__text">{text}</span>
    {:else if text !== undefined}
      {text}
    {:else}
      {@render children?.()}
    {/if}
  </span>
{/key}

<style>
  .glass-swap {
    display: inline-flex;
    align-items: center;
  }

  .glass-swap__letter {
    display: inline-block;
    white-space: pre;
  }

  /* Read by a screen reader, not shown. */
  .glass-swap__text {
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
