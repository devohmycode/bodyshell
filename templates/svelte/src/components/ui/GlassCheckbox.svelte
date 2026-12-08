<script lang="ts">
  // A checkbox under a cap of clear glass: the cap swells while pressed and lights where it was pressed,
  // and the check draws itself in from its short arm to its tip. Space toggles it, square or round.
  // Sizes and optics are the liquid-glass kit's (controls/glass: physics.ts, Checkbox.tsx).
  import { onMount } from 'svelte'
  import type { HTMLButtonAttributes } from 'svelte/elements'
  import { useGlassStage } from './GlassStage.svelte'
  import { CheckboxPart } from './shared/glass/parts/checkbox'

  // What the page sets on the component goes to its button, as on a button of its own; its class and style
  // go to the row around it.
  interface Props extends Omit<HTMLButtonAttributes, 'children' | 'onchange'> {
    /** Whether it is checked; bind it to hold it in the page, or leave it out and the checkbox holds it. */
    checked?: boolean
    /** Whether it is checked at first, when the checkbox holds it. */
    defaultChecked?: boolean
    /** The box's colour when checked: a theme token by default (`hsl(var(--accent))`). */
    color?: string
    shape?: 'square' | 'circle'
    /** What it is for, shown beside it. */
    label?: string
    id?: string
    disabled?: boolean
    onchange?: (checked: boolean) => void
  }

  let {
    checked = $bindable(),
    defaultChecked = false,
    color = 'hsl(var(--accent))',
    shape = 'square',
    label,
    id,
    disabled = false,
    onchange,
    class: className,
    style,
    ...rest
  }: Props = $props()

  const stage = useGlassStage()
  let element = $state<HTMLButtonElement | null>(null)
  const on = $derived(checked ?? defaultChecked)
  const generated = $props.id()
  const controlId = $derived(id ?? generated)
  // A plain object, never a reactive one: the stage moves it every frame.
  let part: CheckboxPart | null = null

  onMount(() => {
    if (element === null) return
    const made = new CheckboxPart(stage, element, on)
    made.onToggle = (next) => {
      checked = next
      onchange?.(next)
    }
    part = made
    const remove = stage.add(made)
    return () => {
      remove()
      made.dispose()
      part = null
    }
  })

  $effect(() => {
    const [now, circle, tone] = [on, shape === 'circle', color]
    if (!part) return
    part.on = now
    part.circle = circle
    part.color = tone
    stage.repaint = true
    stage.mark()
  })
</script>

<div class={['glass-checkbox', className]} {style} data-glass-skip="">
  <button
    {...rest}
    id={controlId}
    bind:this={element}
    type="button"
    class={['glass-checkbox__box', `glass-checkbox__box--${shape}`]}
    role="checkbox"
    aria-checked={on}
    {disabled}
    data-slot="glass-checkbox"
    style:--glass-color={color}
  ></button>
  {#if label !== undefined}
    <label class="glass-checkbox__label" for={controlId}>{label}</label>
  {/if}
</div>

<style>
  .glass-checkbox {
    position: relative;
    z-index: 2;
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .glass-checkbox__box {
    width: 28px;
    height: 28px;
    flex-shrink: 0;
    padding: 0;
    border: 0;
    border-radius: 8px;
    background: transparent;
    cursor: pointer;
    outline: none;
  }

  .glass-checkbox__box--circle {
    border-radius: 999px;
  }

  .glass-checkbox__box:focus-visible {
    outline: 2px solid hsl(var(--accent) / 70%);
    outline-offset: 2px;
  }

  .glass-checkbox__box:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }

  .glass-checkbox__label {
    color: hsl(var(--fg));
    cursor: pointer;
    font-size: 0.875rem;
    font-weight: 500;
    line-height: 1.25;
  }

  /* Before the first picture, and without WebGL2: a plain box. */
  :global([data-glass="css"]) .glass-checkbox__box,
  :global([data-glass="wait"]) .glass-checkbox__box {
    background: hsl(var(--fg) / 5%);
  }

  :global([data-glass="css"]) .glass-checkbox__box[aria-checked="true"],
  :global([data-glass="wait"]) .glass-checkbox__box[aria-checked="true"] {
    background: var(--glass-color);
  }
</style>
