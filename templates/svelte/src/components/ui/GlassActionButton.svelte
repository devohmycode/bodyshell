<script lang="ts">
  // A glass button that runs an action: its arrow floats apart as a droplet, melts back in while held or
  // while the action runs, and splits off again once it is done. Its label changes letter by letter (idle,
  // pending, done) and a screen reader hears each state. Values from the liquid-glass kit (see shared/glass).
  import { onMount } from 'svelte'
  import type { Attachment } from 'svelte/attachments'
  import type { HTMLButtonAttributes } from 'svelte/elements'
  import GlassSwap from './GlassSwap.svelte'
  import { useGlassStage } from './GlassStage.svelte'
  import { drawElement, spinElement } from './shared/glass/motion'
  import { ActionPart, type ActionState } from './shared/glass/parts/action-button'

  // What the page sets on the component goes to its button, as on a button of its own.
  interface Props extends Omit<HTMLButtonAttributes, 'children'> {
    /** What the button says while idle, while the action runs and once it is done. */
    labels: { readonly idle: string; readonly pending: string; readonly success: string }
    /** The action; the button stays pending until the promise it returns settles, and says it is done if it resolves. */
    onaction: () => Promise<unknown> | void
  }

  let { labels, onaction, onclick, ...rest }: Props = $props()

  const stage = useGlassStage()
  let element = $state<HTMLButtonElement | null>(null)
  let label = $state<HTMLSpanElement | null>(null)
  let word = $state<HTMLSpanElement | null>(null)
  let drop = $state<HTMLSpanElement | null>(null)
  let phase = $state<ActionState>('idle')
  const text = $derived(labels[phase])
  // A plain object, never a reactive one: the stage moves it every frame.
  let part: ActionPart | null = null

  /** The label's box follows the new word's width. */
  function follow() {
    if (label && word) label.style.width = `${word.offsetWidth}px`
    part?.setState(phase)
  }

  onMount(() => {
    follow()
    if (element === null) return
    const made = new ActionPart(stage, element)
    made.label = label
    made.drop = drop
    part = made
    const remove = stage.add(made)
    return () => {
      remove()
      made.dispose()
      part = null
    }
  })

  $effect(() => {
    void [phase, labels.idle, labels.pending, labels.success]
    follow()
  })

  $effect(() => {
    if (phase !== 'success') return
    const timer = window.setTimeout(() => {
      phase = 'idle'
    }, 2400)
    return () => clearTimeout(timer)
  })

  // The droplet's icon in each state: an arrow, a turning arc, a check that draws itself.
  const spin: Attachment<SVGSVGElement> = (element) => spinElement(element)
  const draw: Attachment<SVGPathElement> = (element) => {
    drawElement(element)
  }

  function run(event: MouseEvent & { currentTarget: EventTarget & HTMLButtonElement }) {
    onclick?.(event)
    if (phase !== 'idle') return
    phase = 'pending'
    Promise.resolve()
      .then(() => onaction())
      .then(
        () => {
          phase = 'success'
        },
        () => {
          phase = 'idle'
        },
      )
  }
</script>

<span class="glass-action" data-glass-skip="">
  <button
    {...rest}
    bind:this={element}
    type="button"
    class="glass-action__button"
    data-slot="glass-action-button"
    data-state={phase}
    data-done={labels.success}
    aria-busy={phase === 'pending'}
    aria-disabled={phase !== 'idle'}
    onclick={run}
  >
    <span bind:this={label} class="glass-action__label" aria-hidden="true">
      <span bind:this={word} class="glass-action__word">
        <GlassSwap {text} tempo="quick" />
      </span>
    </span>
    <span class="glass-action__room" aria-hidden="true"></span>
    <span bind:this={drop} class="glass-action__drop" aria-hidden="true">
      <GlassSwap swapKey={phase} tempo="quick">
        {#if phase === 'pending'}
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
            {@attach spin}
          >
            <path d="M21 12a9 9 0 1 1-6.22-8.56" />
          </svg>
        {:else if phase === 'success'}
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M4.5 12.75l6 6 9-13.5" {@attach draw} />
          </svg>
        {:else}
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M4 12h14" />
            <path d="m11 5 7 7-7 7" />
          </svg>
        {/if}
      </GlassSwap>
    </span>
    <span class="glass-action__text">{text}</span>
  </button>
  <span role="status" class="glass-action__text">{phase === 'idle' ? '' : text}</span>
</span>

<style>
  .glass-action {
    position: relative;
    z-index: 2;
    display: inline-flex;
  }

  .glass-action__button {
    position: relative;
    display: inline-flex;
    height: 48px;
    align-items: center;
    padding: 0 42px 0 24px;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: hsl(var(--fg));
    cursor: pointer;
    font-size: 15px;
    font-weight: 600;
    line-height: 1;
    outline: none;
    touch-action: none;
    transform-origin: center;
    user-select: none;
    white-space: nowrap;
  }

  .glass-action__button:focus-visible {
    outline: 2px solid hsl(var(--accent) / 70%);
    outline-offset: 2px;
  }

  :global([data-glass='css']) .glass-action__button,
  :global([data-glass='wait']) .glass-action__button {
    background: hsl(var(--bg) / 60%);
    box-shadow: 0 0 0 1px hsl(var(--fg) / 10%);
  }

  .glass-action__label {
    display: inline-block;
    overflow: hidden;
    transition: width 300ms cubic-bezier(0.2, 0.8, 0.2, 1);
    white-space: nowrap;
  }

  .glass-action__word {
    display: inline-block;
  }

  /* The room the droplet takes while idle. */
  .glass-action__room {
    display: inline-block;
    width: 36px;
    transition: width 300ms cubic-bezier(0.2, 0.8, 0.2, 1);
  }

  .glass-action__drop {
    position: absolute;
    top: 0;
    right: 0;
    display: grid;
    width: 48px;
    height: 48px;
    place-items: center;
    transition: translate 300ms cubic-bezier(0.2, 0.8, 0.2, 1);
  }

  .glass-action__drop svg {
    width: 18px;
    height: 18px;
  }

  .glass-action__button[data-state='pending'] .glass-action__room,
  .glass-action__button[data-state='success'] .glass-action__room {
    width: 0;
  }

  .glass-action__button[data-state='pending'] .glass-action__drop,
  .glass-action__button[data-state='success'] .glass-action__drop {
    translate: -3px 0;
  }

  /* Read by a screen reader, not shown. */
  .glass-action__text {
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

  @media (prefers-reduced-motion: reduce) {
    .glass-action__label,
    .glass-action__room,
    .glass-action__drop {
      transition: none;
    }
  }
</style>
