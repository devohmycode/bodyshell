<script lang="ts">
  // A text field of liquid glass on a GlassStage. Type and its clear button pinches off its end as a droplet;
  // clear it and the droplet melts back. When the browser finds the value invalid (a form's submit), the field
  // shakes and the message rises under it, then floats away. Values from the liquid-glass kit (glass-input.tsx,
  // DROPLET_GAP and the droplet springs of engine.ts).
  import { X } from '@lucide/svelte'
  import { onMount, type Snippet, untrack } from 'svelte'
  import type { HTMLInputAttributes } from 'svelte/elements'
  import { useGlassStage } from './GlassStage.svelte'
  import { InputPart } from './shared/glass/parts/input'

  // What the page sets on the component goes to its input, as on an input of its own; its class and style go
  // to the field's box.
  interface Props extends Omit<HTMLInputAttributes, 'value' | 'children'> {
    /** The field's name, shown above it. */
    label?: string
    /** The clear button's accessible name. */
    clearLabel: string
    /** The message shown when the browser finds the value invalid (on a form's submit): the field shakes and it rises under the field. */
    invalidMessage?: (validity: ValidityState) => string
    /** The text; bind it to hold it in the page, or leave it out and the field holds it. */
    value?: string
    id?: string
    /** An icon at the start of the field. */
    icon?: Snippet
  }

  let {
    label,
    clearLabel,
    invalidMessage,
    value = $bindable(),
    id,
    icon,
    class: className,
    style,
    oninput,
    'aria-describedby': describedBy,
    ...rest
  }: Props = $props()

  const stage = useGlassStage()
  let root = $state<HTMLDivElement | null>(null)
  let field = $state<HTMLDivElement | null>(null)
  let input = $state<HTMLInputElement | null>(null)
  let clear = $state<HTMLButtonElement | null>(null)
  let pills = $state<HTMLDivElement | null>(null)
  let message = $state<HTMLSpanElement | null>(null)
  const generated = $props.id()
  const inputId = $derived(id ?? generated)
  const messageId = $derived(`${inputId}-message`)
  const described = $derived([describedBy, messageId].filter(Boolean).join(' '))
  // A plain object, never a reactive one: the stage moves it every frame.
  let part: InputPart | null = null

  onMount(() => {
    if (!root || !field || !input || !clear || !pills || !message) return
    const made = new InputPart(stage, { root, field, input, clear, pills, message })
    made.invalidMessage = invalidMessage
    part = made
    const remove = stage.add(made)
    return () => {
      remove()
      made.dispose()
      part = null
    }
  })

  $effect(() => {
    const now = invalidMessage
    if (part) part.invalidMessage = now
  })

  // A value the page sets moves the droplet too.
  $effect(() => {
    void value
    untrack(() => part?.sync())
  })

  function typed(event: Event & { currentTarget: EventTarget & HTMLInputElement }) {
    value = event.currentTarget.value
    oninput?.(event)
  }
</script>

<div
  bind:this={root}
  class={['glass-input', className]}
  {style}
  data-slot="glass-input"
  data-glass-skip=""
>
  {#if label !== undefined}
    <label class="glass-input__label" for={inputId}>{label}</label>
  {/if}
  <div bind:this={field} class="glass-input__field">
    {@render icon?.()}
    <input
      {...rest}
      {value}
      id={inputId}
      bind:this={input}
      class="glass-input__control"
      aria-describedby={described}
      oninput={typed}
    />
    <span class="glass-input__room" aria-hidden="true"></span>
    <button
      bind:this={clear}
      type="button"
      class="glass-input__clear"
      aria-label={clearLabel}
      aria-hidden="true"
      tabindex="-1"
    >
      <X aria-hidden="true" strokeWidth={2.25} />
    </button>
  </div>
  <div bind:this={pills} class="glass-input__pills" aria-hidden="true"></div>
  <span id={messageId} bind:this={message} class="glass-input__message"></span>
</div>

<style>
  .glass-input {
    position: relative;
    z-index: 2;
    min-width: 0;
  }

  .glass-input__label {
    position: absolute;
    bottom: calc(100% + 8px);
    left: 16px;
    color: hsl(var(--fg));
    font-size: 0.875rem;
    font-weight: 500;
    line-height: 1;
  }

  .glass-input__field {
    position: relative;
    display: flex;
    height: 40px;
    align-items: center;
    padding: 0 16px;
    border-radius: 999px;
    color: hsl(var(--fg));
    gap: 8px;
  }

  .glass-input__field:has(.glass-input__control:focus-visible) {
    outline: 2px solid hsl(var(--accent) / 70%);
    outline-offset: 2px;
  }

  .glass-input__field > :global(svg) {
    width: 16px;
    height: 16px;
    flex-shrink: 0;
    color: hsl(var(--muted));
  }

  :global([data-glass='css']) .glass-input__field {
    background: hsl(var(--bg) / 70%);
    box-shadow: 0 0 0 1px hsl(var(--fg) / 10%);
  }

  :global([data-glass='wait']) .glass-input__field {
    background: hsl(var(--bg) / 70%);
  }

  .glass-input__control {
    min-width: 0;
    height: 100%;
    flex: 1;
    padding: 0;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    font-size: 0.875rem;
    font-weight: 500;
    outline: none;
  }

  .glass-input__control::placeholder {
    color: hsl(var(--muted));
    font-weight: 400;
  }

  /* The room the clear button takes while there is text. */
  .glass-input__room {
    width: 0;
    flex-shrink: 0;
    margin-left: -8px;
    transition: width 300ms cubic-bezier(0.2, 0.8, 0.2, 1);
  }

  .glass-input__field:global([data-out]) .glass-input__room {
    width: 42px;
  }

  .glass-input__clear {
    position: absolute;
    top: 0;
    right: 0;
    display: grid;
    width: 40px;
    height: 40px;
    padding: 0;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: inherit;
    cursor: pointer;
    filter: blur(6px);
    opacity: 0;
    outline: none;
    place-items: center;
    pointer-events: none;
    scale: 0.4;
    transition:
      opacity 150ms cubic-bezier(0.2, 0.8, 0.2, 1),
      scale 150ms cubic-bezier(0.2, 0.8, 0.2, 1),
      filter 150ms cubic-bezier(0.2, 0.8, 0.2, 1);
  }

  .glass-input__clear:focus-visible {
    outline: 2px solid hsl(var(--accent) / 70%);
    outline-offset: 2px;
  }

  .glass-input__clear :global(svg) {
    width: 16px;
    height: 16px;
  }

  .glass-input__field:global([data-out]) .glass-input__clear {
    filter: none;
    opacity: 0.7;
    pointer-events: auto;
    scale: 1;
    transition-delay: 150ms;
    transition-duration: 300ms;
  }

  /* The messages: each pill rises under the field, then floats away (the part makes them). */
  .glass-input__pills {
    position: absolute;
    z-index: 1;
    top: calc(100% + 12px);
    right: 0;
    left: 0;
    display: grid;
    height: 0;
    justify-items: center;
  }

  .glass-input__pills :global(.glass-input__pill) {
    padding: 6px 14px;
    border-radius: 999px;
    backdrop-filter: blur(3px);
    background: hsl(var(--danger) / 12%);
    color: hsl(var(--danger));
    font-size: 0.875rem;
    grid-column: 1;
    grid-row: 1;
    letter-spacing: 0.02em;
    line-height: 1.25rem;
    white-space: nowrap;
  }

  /* Read by a screen reader, not shown. */
  .glass-input__message {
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
    .glass-input__room,
    .glass-input__clear {
      transition: none;
    }
  }
</style>
