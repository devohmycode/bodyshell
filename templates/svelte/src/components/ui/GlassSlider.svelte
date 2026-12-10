<script lang="ts">
  // A slider whose thumb is liquid glass: a small pill at rest that opens into a wide lens while held and
  // stretches as it moves. Drag it, click the track to jump, or use the arrow keys (a native range input).
  // Sizes and optics are the liquid-glass kit's (controls/glass: physics.ts, RangeSlider.tsx).
  import { onMount, type Snippet } from 'svelte'
  import { useGlassStage } from './GlassStage.svelte'
  import { clamp } from './shared/glass/motion'
  import { SliderPart } from './shared/glass/parts/slider'

  interface Props {
    /** What the slider sets, shown over it. */
    label: string
    /** The value; bind it to hold it in the page, or leave it out and the slider holds it. */
    value?: number
    /** The value at first, when the slider holds it. */
    defaultValue?: number
    min?: number
    max?: number
    step?: number
    /** The filled part's colour: a theme token by default (`hsl(var(--accent))`). */
    color?: string
    id?: string
    disabled?: boolean
    /** Passed to the range input. */
    'aria-describedby'?: string
    onchange?: (value: number) => void
    /** An icon before the track. */
    start?: Snippet
    /** An icon after the track. */
    end?: Snippet
  }

  let {
    label,
    value = $bindable(),
    defaultValue,
    min = 0,
    max = 100,
    step = 1,
    color = 'hsl(var(--accent))',
    id,
    disabled = false,
    'aria-describedby': describedBy,
    onchange,
    start,
    end,
  }: Props = $props()

  const stage = useGlassStage()
  let track = $state<HTMLDivElement | null>(null)
  let input = $state<HTMLInputElement | null>(null)
  const current = $derived(clamp(value ?? defaultValue ?? min, min, max))
  const fraction = $derived(max > min ? (current - min) / (max - min) : 0)
  const generated = $props.id()
  const controlId = $derived(id ?? generated)
  // A plain object, never a reactive one: the stage moves it every frame.
  let part: SliderPart | null = null

  function change(next: number) {
    const rounded = Math.round(next / step) * step
    value = rounded
    onchange?.(rounded)
  }

  onMount(() => {
    if (track === null || input === null) return
    const made = new SliderPart(stage, track, input, fraction)
    made.onValue = change
    part = made
    const remove = stage.add(made)
    return () => {
      remove()
      made.dispose()
      part = null
    }
  })

  $effect(() => {
    const settings = { min, max, stepSize: step, color, target: fraction }
    if (!part) return
    Object.assign(part, settings)
    stage.repaint = true
    stage.mark()
  })

  function onInput(event: Event & { currentTarget: HTMLInputElement }) {
    change(Number(event.currentTarget.value))
  }
</script>

<div class="glass-slider" data-slot="glass-slider" data-glass-skip="">
  <div class="glass-slider__head">
    <label for={controlId}>{label}</label>
    <output class="glass-slider__value" for={controlId}>{current}</output>
  </div>
  <div class="glass-slider__row">
    {@render start?.()}
    <div bind:this={track} class="glass-slider__track">
      <input
        id={controlId}
        bind:this={input}
        class="glass-slider__input"
        type="range"
        {min}
        {max}
        {step}
        value={current}
        {disabled}
        aria-describedby={describedBy}
        style:accent-color={color}
        oninput={onInput}
      />
    </div>
    {@render end?.()}
  </div>
</div>

<style>
  .glass-slider {
    position: relative;
    z-index: 2;
    display: flex;
    width: 280px;
    max-width: 100%;
    flex-direction: column;
    gap: 8px;
  }

  .glass-slider__head {
    display: flex;
    justify-content: space-between;
    padding: 0 4px;
    color: hsl(var(--fg));
    font-size: 13px;
    font-weight: 500;
    line-height: 1.25;
  }

  .glass-slider__value {
    color: hsl(var(--muted));
    font-variant-numeric: tabular-nums;
  }

  .glass-slider__row {
    display: flex;
    align-items: center;
    color: hsl(var(--muted));
    gap: 16px;
  }

  .glass-slider__row > :global(svg) {
    width: 16px;
    height: 16px;
    flex-shrink: 0;
  }

  .glass-slider__track {
    position: relative;
    height: 33.5px;
    flex: 1;
    border-radius: 999px;
    cursor: grab;
    touch-action: pan-y;
  }

  .glass-slider__track:active {
    cursor: grabbing;
  }

  .glass-slider__track:has(input:focus-visible) {
    outline: 2px solid hsl(var(--accent) / 70%);
    outline-offset: 4px;
  }

  .glass-slider__input {
    position: absolute;
    width: 100%;
    height: 100%;
    margin: 0;
    inset: 0;
    opacity: 0;
    pointer-events: none;
  }

  /* The range input itself shows before the first picture and without WebGL2. */
  :global([data-glass='css']) .glass-slider__input,
  :global([data-glass='wait']) .glass-slider__input {
    opacity: 1;
    pointer-events: auto;
  }

  .glass-slider__input:focus-visible {
    outline: none;
  }
</style>
