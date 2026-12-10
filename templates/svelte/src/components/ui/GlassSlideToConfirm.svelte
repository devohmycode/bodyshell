<script lang="ts">
  // Slide to confirm: a glass thumb dragged to the end of its track runs an action, then the track draws in
  // to the thumb while it runs and the thumb takes the accent colour once it is done. A flick past half way
  // confirms too; let go early and it springs back. Values from the liquid-glass kit (see shared/glass).
  import { onMount } from 'svelte'
  import GlassSwap from './GlassSwap.svelte'
  import { useGlassStage } from './GlassStage.svelte'
  import { CHEVRON, SlidePart } from './shared/glass/parts/slide-to-confirm'

  interface Props {
    /** What the track says, and the slider's name: "Slide to send". */
    label: string
    /** What it says while the action runs, and once it is done. */
    labels: { readonly pending: string; readonly success: string }
    /** The action; the slide stays pending until the promise it returns settles, and says it is done if it resolves. */
    onconfirm: () => Promise<unknown> | void
  }

  let { label, labels, onconfirm }: Props = $props()

  const stage = useGlassStage()
  let box = $state<HTMLDivElement | null>(null)
  let track = $state<HTMLDivElement | null>(null)
  let thumb = $state<HTMLDivElement | null>(null)
  let line = $state<SVGPolylineElement | null>(null)
  let spin = $state<SVGPathElement | null>(null)
  let status = $state<HTMLDivElement | null>(null)
  let phase = $state<'idle' | 'pending' | 'success'>('idle')
  const said = $derived(phase === 'idle' ? '' : labels[phase])
  const chevron = CHEVRON.join(' ')
  // A plain object, never a reactive one: the stage moves it every frame.
  let part: SlidePart | null = null

  onMount(() => {
    if (!box || !track || !thumb || !line || !spin || !status) return
    const made = new SlidePart(stage, { box, track, thumb, line, spin, status })
    made.onStatus = (now) => {
      phase = now
    }
    made.label = label
    made.onConfirm = () => onconfirm()
    part = made
    const remove = stage.add(made)
    stage.repaint = true
    stage.mark()
    return () => {
      remove()
      made.dispose()
      part = null
    }
  })

  $effect(() => {
    const now = label
    if (!part || part.label === now) return
    part.label = now
    stage.repaint = true
    stage.mark()
  })
</script>

<div bind:this={box} class="glass-slide" data-slot="glass-slide-to-confirm" data-glass-skip="">
  <div
    bind:this={track}
    class="glass-slide__track"
    role="slider"
    tabindex="0"
    aria-label={label}
    aria-valuemin="0"
    aria-valuemax="100"
    aria-valuenow="0"
    data-pending={labels.pending}
    data-success={labels.success}
  >
    <span class="glass-slide__label" aria-hidden="true">{label}</span>
  </div>
  <div bind:this={thumb} class="glass-slide__thumb" aria-hidden="true">
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2.25"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <polyline bind:this={line} points={chevron} />
      <path
        bind:this={spin}
        class="glass-slide__spin"
        d="M21 12a9 9 0 1 1-6.22-8.56"
        stroke-width="2.5"
        opacity="0"
      />
    </svg>
  </div>
  <div bind:this={status} class="glass-slide__status" aria-hidden="true">
    <GlassSwap whole swapKey={phase} text={said} />
  </div>
  <span role="status" class="glass-slide__said">{said}</span>
</div>

<style>
  .glass-slide {
    position: relative;
    z-index: 2;
    width: 256px;
    max-width: 100%;
    height: 96px;
  }

  .glass-slide__track {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 96px;
    border-radius: 999px;
    cursor: grab;
    outline: none;
    touch-action: pan-y;
  }

  .glass-slide__track:focus-visible {
    outline: 2px solid hsl(var(--accent) / 70%);
    outline-offset: 2px;
  }

  .glass-slide__track:active {
    cursor: grabbing;
  }

  /* The label is painted under the glass; before the first picture and without WebGL2 it shows here. */
  .glass-slide__label {
    position: absolute;
    top: 50%;
    right: 0;
    left: 96px;
    color: hsl(var(--muted));
    font-size: 1.25rem;
    font-weight: 500;
    line-height: 1.75rem;
    pointer-events: none;
    text-align: center;
    transform: translateY(-50%);
    visibility: hidden;
  }

  .glass-slide__thumb {
    position: absolute;
    top: 0;
    left: 0;
    display: grid;
    width: 88px;
    height: 88px;
    border-radius: 999px;
    color: hsl(var(--fg));
    place-items: center;
    pointer-events: none;
    transform-origin: center;
    transition: color 150ms;
  }

  /* Set by the glass once the thumb takes the accent colour. */
  .glass-slide__thumb:global([data-lit='true']) {
    color: hsl(var(--accent-fg));
  }

  .glass-slide__thumb svg {
    width: 32px;
    height: 32px;
  }

  .glass-slide__spin {
    transform-box: view-box;
    transform-origin: 12px 12px;
  }

  .glass-slide__status {
    position: absolute;
    top: 50%;
    color: hsl(var(--fg));
    font-size: 1.25rem;
    font-weight: 500;
    line-height: 24px;
    opacity: 0;
    pointer-events: none;
    transform: translateY(-50%);
    white-space: nowrap;
  }

  :global([data-glass='css']) .glass-slide__track,
  :global([data-glass='wait']) .glass-slide__track {
    background: hsl(var(--fg) / 6%);
  }

  :global([data-glass='css']) .glass-slide__label,
  :global([data-glass='wait']) .glass-slide__label {
    visibility: visible;
  }

  :global([data-glass='css']) .glass-slide__thumb,
  :global([data-glass='wait']) .glass-slide__thumb {
    background: hsl(var(--bg));
    box-shadow:
      0 4px 6px -1px hsl(0 0% 0% / 10%),
      0 2px 4px -2px hsl(0 0% 0% / 10%);
  }

  /* Read by a screen reader, not shown. */
  .glass-slide__said {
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
