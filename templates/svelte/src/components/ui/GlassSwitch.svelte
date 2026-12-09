<script lang="ts">
  // A switch whose knob is liquid glass: a pill at rest that swells into a clear lens while it crosses the
  // track, then frosts back over where it lands. Tap it, drag it or flick it; Space and Enter toggle it.
  // Sizes and optics are the liquid-glass kit's (controls/glass: physics.ts, Switch.tsx).
  import { onMount } from 'svelte'
  import type { HTMLButtonAttributes } from 'svelte/elements'
  import { useGlassStage } from './GlassStage.svelte'
  import { SwitchPart } from './shared/glass/parts/switch'

  // What the page sets on the component goes to its button, as on a button of its own; its class and style
  // go to the row around it.
  interface Props extends Omit<HTMLButtonAttributes, 'children' | 'onchange'> {
    /** Whether it is on; bind it to hold it in the page, or leave it out and the switch holds it. */
    checked?: boolean
    /** Whether it is on at first, when the switch holds it. */
    defaultChecked?: boolean
    /** The track's colour when on: a theme token by default (`hsl(var(--accent))`). */
    color?: string
    /** The setting's name, shown beside the switch. */
    label?: string
    /** A line under the label. */
    description?: string
    id?: string
    disabled?: boolean
    onchange?: (checked: boolean) => void
  }

  let {
    checked = $bindable(),
    defaultChecked = false,
    color = 'hsl(var(--accent))',
    label,
    description,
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
  let part: SwitchPart | null = null

  onMount(() => {
    if (element === null) return
    const made = new SwitchPart(stage, element, on)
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
    const [now, tone] = [on, color]
    if (!part) return
    part.on = now
    part.color = tone
    stage.repaint = true
    stage.mark()
  })
</script>

<div class={['glass-switch', className]} {style} data-glass-skip="">
  <button
    {...rest}
    id={controlId}
    bind:this={element}
    type="button"
    class="glass-switch__control"
    role="switch"
    aria-checked={on}
    {disabled}
    data-slot="glass-switch"
    style:--glass-color={color}
  ></button>
  {#if label !== undefined}
    <label class="glass-switch__label" for={controlId}>
      {label}
      {#if description !== undefined}
        <small class="glass-switch__description">{description}</small>
      {/if}
    </label>
  {/if}
</div>

<style>
  .glass-switch {
    position: relative;
    z-index: 2;
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .glass-switch__control {
    width: 82px;
    height: 36px;
    flex-shrink: 0;
    padding: 0;
    border: 0;
    border-radius: 999px;
    background: transparent;
    cursor: pointer;
    outline: none;
    touch-action: none;
  }

  .glass-switch__control:focus-visible {
    outline: 2px solid hsl(var(--accent) / 70%);
    outline-offset: 2px;
  }

  .glass-switch__control:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }

  .glass-switch__label {
    color: hsl(var(--fg));
    cursor: pointer;
    font-size: 0.875rem;
    font-weight: 500;
    line-height: 1.25;
  }

  .glass-switch__description {
    display: block;
    color: hsl(var(--muted));
    font-size: 0.75rem;
    font-weight: 400;
  }

  /* Before the first picture, and without WebGL2: a plain track. */
  :global([data-glass='css']) .glass-switch__control,
  :global([data-glass='wait']) .glass-switch__control {
    background: hsl(var(--muted) / 40%);
  }

  :global([data-glass='css']) .glass-switch__control[aria-checked='true'],
  :global([data-glass='wait']) .glass-switch__control[aria-checked='true'] {
    background: var(--glass-color);
  }
</style>
