<script lang="ts" module>
  export type { GlassSweepColors, GlassSweepFrom } from './shared/glass/parts/sweep'
</script>

<script lang="ts">
  // A glass button that turns its GlassStage behind a wave of colour. While its action runs the stage leans in
  // towards the button (1.5 s at least); when it is done the stage is struck further in, `onturn` lets the page
  // change what the stage shows, and a ring of colour opens from under the button with the new page behind it,
  // bending and blurring the picture as it passes and leaving its colour on the edges. Through `bind:this` it
  // turns the stage from a side too. Under reduced motion, or without WebGL2, the page simply changes. Values
  // from the liquid-glass kit (glass-sweep.ts) and, for the wave, Distortion Waves by Jakub Antalik (MIT; see
  // shared/glass/sweep.ts).
  import { flushSync, onMount, type Snippet } from 'svelte'
  import type { HTMLButtonAttributes } from 'svelte/elements'
  import { useGlassStage } from './GlassStage.svelte'
  import type { Rgb } from './shared/glass/lens'
  import {
    type GlassSweepColors,
    type GlassSweepFrom,
    sleep,
    SweepPart,
  } from './shared/glass/parts/sweep'

  // What the page sets on the component goes to its button, as on a button of its own.
  interface Props extends Omit<HTMLButtonAttributes, 'type'> {
    /** The work the button starts: the stage leans in until it settles (a rejection lets the stage go). */
    onaction?: () => unknown
    /** The wave's colours: deep, vivid, light, pale (any CSS colour or theme token); the kit's own palette by default. */
    colors?: GlassSweepColors
    type?: 'button' | 'submit' | 'reset'
    /** The work is done: change what the stage shows now, and the wave uncovers it. */
    onturn?: () => void
    /** The wave has crossed. */
    onsettled?: () => void
    /** The label: a GlassSwap changes it letter by letter. */
    children?: Snippet
  }

  let {
    onaction,
    colors,
    type = 'button',
    onturn,
    onsettled,
    'aria-disabled': ariaDisabled,
    onclick,
    class: className,
    children,
    ...rest
  }: Props = $props()

  const stage = useGlassStage()
  let element = $state<HTMLButtonElement | null>(null)
  let wrap = $state<HTMLSpanElement | null>(null)
  let busy = $state(false)
  // A plain object, never a reactive one: the stage moves it every frame.
  let part: SweepPart | null = null

  onMount(() => {
    if (element === null || wrap === null) return
    const made = new SweepPart(stage, element, wrap)
    part = made
    const remove = stage.add(made)
    return () => {
      remove()
      made.dispose()
      part = null
    }
  })

  /** The colours as the lens takes them. */
  function resolve(list: GlassSweepColors | undefined): readonly [Rgb, Rgb, Rgb, Rgb] | null {
    return list
      ? [
          stage.color(list[0]).rgb,
          stage.color(list[1]).rgb,
          stage.color(list[2]).rgb,
          stage.color(list[3]).rgb,
        ]
      : null
  }

  // The part changes the page, then takes its picture: the page is brought up to date at once, so the
  // picture shows the new page.
  function run(
    from: GlassSweepFrom,
    change: () => void,
    work: Promise<unknown>,
    list: GlassSweepColors | undefined,
  ) {
    const made = part
    if (!made || made.busy) return Promise.resolve()
    busy = true
    const now = () => {
      change()
      flushSync()
    }
    return made.turn(from, resolve(list), now, work).finally(() => {
      busy = false
    })
  }

  /** Whether the page or a turn under way keeps the button from starting one. */
  const blocked = $derived(busy || ariaDisabled === true || ariaDisabled === 'true')

  function press(event: MouseEvent & { currentTarget: EventTarget & HTMLButtonElement }) {
    onclick?.(event)
    if (blocked) return
    const work = Promise.resolve().then(() => onaction?.())
    run('center', () => onturn?.(), work, colors)
      .then(() => onsettled?.())
      .catch(() => {})
  }

  /**
   * Turns the stage: it leans in towards `from` while `work` runs (a promise, or milliseconds; 1.5 s at least),
   * then `change` shows the new page and the wave uncovers it. Resolves once the wave has crossed.
   */
  export function turn(options: {
    readonly from: GlassSweepFrom
    readonly change: () => void
    readonly work?: Promise<unknown> | number
    readonly colors?: GlassSweepColors
  }): Promise<void> {
    const { from, change, work = 0, colors: list } = options
    return run(from, change, typeof work === 'number' ? sleep(work) : work, list).catch(() => {})
  }
</script>

<span bind:this={wrap} class="glass-sweep" data-glass-skip="">
  <button
    {...rest}
    bind:this={element}
    {type}
    class={['glass-sweep__button', className]}
    aria-disabled={blocked ? true : ariaDisabled}
    data-slot="glass-sweep"
    onclick={press}
  >
    {@render children?.()}
  </button>
</span>

<style>
  .glass-sweep {
    position: relative;
    z-index: 2;
    display: inline-block;
  }

  .glass-sweep__button {
    display: inline-flex;
    height: 48px;
    align-items: center;
    padding: 0 22px;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: hsl(var(--fg));
    cursor: pointer;
    font-size: 15px;
    font-weight: 600;
    gap: 8px;
    line-height: 1;
    outline: none;
    touch-action: none;
    transform-origin: center;
  }

  .glass-sweep__button:focus-visible {
    outline: 2px solid hsl(var(--accent) / 70%);
    outline-offset: 2px;
  }

  .glass-sweep__button[aria-disabled='true'] {
    cursor: default;
  }

  .glass-sweep__button:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }

  .glass-sweep__button :global(svg) {
    width: 16px;
    height: 16px;
    flex-shrink: 0;
  }

  :global([data-glass='css']) .glass-sweep__button {
    background: hsl(var(--bg) / 60%);
    box-shadow: 0 0 0 1px hsl(var(--fg) / 10%);
  }

  :global([data-glass='wait']) .glass-sweep__button {
    background: hsl(var(--bg) / 60%);
  }
</style>
