<script lang="ts">
  // A dialog of liquid glass on a GlassStage: a glass button opens a pane of frosted glass over the stage. The
  // pane rises a little past its size, then settles, while the stage dims behind it and the button fades out.
  // Escape and a press outside ask to close it; focus stays in the pane while it is open, and goes back to the
  // button after. A button marked `data-glass-close` lets in the soft light of a choice where it is pressed.
  // The pane and the dim cover the stage: put the dialog straight in its GlassStage. Values from the
  // liquid-glass kit (glass-dialog.tsx, the Card's glass).
  import { onMount, type Snippet, untrack } from 'svelte'
  import type { HTMLAttributes } from 'svelte/elements'
  import { useGlassStage } from './GlassStage.svelte'
  import { DialogPart } from './shared/glass/parts/dialog'

  // What the page sets on the component goes to the pane.
  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'role' | 'children'> {
    /** Whether the pane is open (bind:open). */
    open: boolean
    /** The button's accessible name, when what it shows is not text. */
    triggerLabel?: string
    title: string
    description?: string
    /** What the glass button that opens it shows: an icon and a label (a GlassSwap changes it letter by letter). */
    trigger?: Snippet
    /** The pane's content, under its title: mark the buttons that close it `data-glass-close`. */
    children?: Snippet
  }

  let {
    open = $bindable(),
    triggerLabel,
    title,
    description,
    trigger: triggerContent,
    class: className,
    children,
    ...rest
  }: Props = $props()

  const stage = useGlassStage()
  let trigger = $state<HTMLButtonElement | null>(null)
  let wrap = $state<HTMLSpanElement | null>(null)
  let pane = $state<HTMLDivElement | null>(null)
  let dim = $state<HTMLDivElement | null>(null)
  const id = $props.id()
  // A plain object, never a reactive one: the stage moves it every frame.
  let part: DialogPart | null = null

  onMount(() => {
    if (!trigger || !wrap || !pane || !dim) return
    const made = new DialogPart(stage, { trigger, wrap, pane, dim })
    made.onClose = () => {
      open = false
    }
    part = made
    const remove = stage.add(made)
    return () => {
      remove()
      made.dispose()
      part = null
    }
  })

  // After the page has rendered what the pane holds, so its first field takes the focus.
  $effect(() => {
    const now = open
    untrack(() => {
      if (now) part?.show()
      else part?.hide()
    })
  })
</script>

<span bind:this={wrap} class="glass-dialog__wrap" data-glass-skip="">
  <button
    bind:this={trigger}
    type="button"
    class="glass-dialog__trigger"
    aria-haspopup="dialog"
    aria-expanded={open}
    aria-label={triggerLabel}
    data-slot="glass-dialog-trigger"
    onclick={() => (open = true)}
  >
    {@render triggerContent?.()}
  </button>
</span>
<div bind:this={dim} class="glass-dialog__dim" hidden data-glass-skip="" aria-hidden="true"></div>
<div
  {...rest}
  bind:this={pane}
  class={['glass-dialog', className]}
  hidden
  role="dialog"
  aria-modal="true"
  aria-labelledby="{id}-title"
  aria-describedby={description === undefined ? undefined : `${id}-description`}
  data-slot="glass-dialog"
  data-glass-skip=""
>
  <h2 id="{id}-title" class="glass-dialog__title">{title}</h2>
  {#if description !== undefined}
    <p id="{id}-description" class="glass-dialog__description">{description}</p>
  {/if}
  {@render children?.()}
</div>

<style>
  .glass-dialog__wrap {
    position: relative;
    z-index: 2;
    display: inline-block;
    flex-shrink: 0;
  }

  .glass-dialog__trigger {
    display: inline-flex;
    height: 48px;
    align-items: center;
    padding: 0 20px;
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

  .glass-dialog__trigger:focus-visible {
    outline: 2px solid hsl(var(--accent) / 70%);
    outline-offset: 2px;
  }

  .glass-dialog__trigger :global(svg) {
    width: 16px;
    height: 16px;
    flex-shrink: 0;
  }

  :global([data-glass='css']) .glass-dialog__trigger {
    background: hsl(var(--bg) / 60%);
    box-shadow: 0 0 0 1px hsl(var(--fg) / 10%);
  }

  :global([data-glass='wait']) .glass-dialog__trigger {
    background: hsl(var(--bg) / 60%);
  }

  .glass-dialog__dim {
    position: absolute;
    background: hsl(0 0% 0% / 30%);
    inset: 0;
  }

  .glass-dialog {
    position: absolute;
    z-index: 2;
    display: flex;
    width: min(360px, 100% - 32px);
    height: fit-content;
    flex-direction: column;
    padding: 23px 22px 14px;
    margin: auto;
    border-radius: 38px;
    box-shadow:
      0 16.5px 36px hsl(0 0% 0% / 8%),
      0 26.4px 55.9px hsl(0 0% 0% / 8%),
      0 28px 70px hsl(0 0% 0% / 16%);
    color: hsl(var(--fg));
    font-size: 15px;
    gap: 16px;
    inset: 0;
    line-height: 1.25rem;
  }

  .glass-dialog__dim[hidden],
  .glass-dialog[hidden] {
    display: none;
  }

  :global([data-glass='css']) .glass-dialog {
    backdrop-filter: blur(10px);
    background: hsl(var(--bg) / 60%);
  }

  :global([data-glass='wait']) .glass-dialog {
    background: hsl(var(--bg) / 85%);
  }

  .glass-dialog__title {
    margin: 0;
    font-size: 17px;
    font-weight: 600;
    line-height: 22px;
  }

  .glass-dialog__description {
    margin: -10px 0 0;
    color: hsl(var(--muted));
  }
</style>
