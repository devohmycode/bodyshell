<script lang="ts">
  // A popover of liquid glass on a GlassStage: its button lets go of its label and its glass grows up into the
  // popover, then folds back. A button marked `data-glass-close` inside it closes it (its own click does the
  // rest); so do Escape, Tab out of it and a press outside. Values from the liquid-glass kit (glass-popup.tsx,
  // its MORPH).
  import { onMount, type Snippet } from 'svelte'
  import { useGlassStage } from './GlassStage.svelte'
  import { MorphPopup } from './shared/glass/popup'

  interface Props {
    /** The button's accessible name, when what it shows is not text. */
    triggerLabel?: string
    title: string
    description?: string
    /** Told when it opens or closes. */
    onopenchange?: (open: boolean) => void
    /** What the glass button shows: an icon and its label (a GlassSwap comes back letter by letter). */
    trigger?: Snippet
    /** The popover's content: mark the buttons that close it `data-glass-close`. */
    children?: Snippet
  }

  let {
    triggerLabel,
    title,
    description,
    onopenchange,
    trigger: triggerContent,
    children,
  }: Props = $props()

  const stage = useGlassStage()
  let root = $state<HTMLDivElement | null>(null)
  let trigger = $state<HTMLButtonElement | null>(null)
  let wrap = $state<HTMLSpanElement | null>(null)
  let shadow = $state<HTMLSpanElement | null>(null)
  let panel = $state<HTMLDivElement | null>(null)
  let list = $state<HTMLDivElement | null>(null)
  const id = $props.id()

  onMount(() => {
    if (!root || !trigger || !wrap || !panel || !list) return
    const made = new MorphPopup(stage, { root, trigger, wrap, panel, list, shadow }, -1, 26)
    made.onOpenChange = (open) => onopenchange?.(open)
    const remove = stage.add(made)
    return () => {
      remove()
      made.dispose()
    }
  })
</script>

<div bind:this={root} class="glass-popover" data-slot="glass-popover" data-glass-skip="">
  <span bind:this={wrap} class="glass-popover__wrap">
    <button
      bind:this={trigger}
      type="button"
      class="glass-popover__trigger"
      aria-haspopup="dialog"
      aria-expanded="false"
      aria-controls="{id}-panel"
      aria-label={triggerLabel}
    >
      {@render triggerContent?.()}
    </button>
  </span>
  <span bind:this={shadow} class="glass-popover__shadow" aria-hidden="true"></span>
  <div
    id="{id}-panel"
    bind:this={panel}
    class="glass-popover__panel"
    role="dialog"
    aria-labelledby="{id}-title"
    aria-describedby={description === undefined ? undefined : `${id}-description`}
    hidden
  >
    <div bind:this={list} class="glass-popover__body">
      <h2 id="{id}-title" class="glass-popover__title">{title}</h2>
      {#if description !== undefined}
        <p id="{id}-description" class="glass-popover__description">{description}</p>
      {/if}
      {@render children?.()}
    </div>
  </div>
</div>

<style>
  .glass-popover {
    position: relative;
    z-index: 2;
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .glass-popover__wrap {
    display: block;
  }

  .glass-popover__trigger {
    display: inline-flex;
    height: 48px;
    align-items: center;
    justify-content: center;
    padding: 0 20px;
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

  .glass-popover__trigger:focus-visible {
    outline: 2px solid hsl(var(--accent) / 70%);
    outline-offset: 2px;
  }

  /* The button lets go of what it shows while the popover is out. */
  .glass-popover__trigger:global([data-away]) > :global(*) {
    opacity: 0;
  }

  .glass-popover__trigger :global(svg) {
    width: 16px;
    height: 16px;
    flex-shrink: 0;
  }

  :global([data-glass='css']) .glass-popover__trigger {
    background: hsl(var(--bg) / 60%);
    box-shadow: 0 0 0 1px hsl(var(--fg) / 10%);
  }

  :global([data-glass='wait']) .glass-popover__trigger {
    background: hsl(var(--bg) / 60%);
  }

  /* A box that follows the popover's glass and casts its shadow. */
  .glass-popover__shadow {
    position: absolute;
    top: 0;
    left: 0;
    box-shadow:
      0 20px 48px hsl(0 0% 0% / 10.5%),
      0 3px 10px hsl(0 0% 0% / 4.5%);
    opacity: 0;
    pointer-events: none;
  }

  .glass-popover__panel {
    position: absolute;
    z-index: 2;
    top: 50%;
    left: 50%;
    width: 288px;
    max-width: calc(100vw - 16px);
    color: hsl(var(--fg));
    translate: -50% -50%;
  }

  .glass-popover__panel[hidden] {
    display: none;
  }

  :global([data-glass='css']) .glass-popover__panel {
    border: 1px solid hsl(var(--line));
    border-radius: 24px;
    backdrop-filter: blur(16px);
    background: hsl(var(--bg) / 85%);
  }

  .glass-popover__body {
    display: flex;
    flex-direction: column;
    padding: 16px;
    gap: 12px;
    transform-origin: center;
  }

  .glass-popover__title {
    padding: 0 4px;
    margin: 0;
    font-size: 1rem;
    font-weight: 600;
    letter-spacing: -0.01em;
    line-height: 1.3;
  }

  .glass-popover__description {
    padding: 0 4px;
    margin: -8px 0 0;
    color: hsl(var(--muted));
    font-size: 0.875rem;
    line-height: 1.625;
  }
</style>
