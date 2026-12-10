<script lang="ts" module>
  export interface StepEntry {
    title: string
    description?: string
  }
</script>

<script lang="ts">
  // The steps of a task in order, the one in progress marked and the ones done ticked. A click, Enter or Space
  // opens a step, arrow keys move between steps; `linear` keeps one from jumping past the next step.
  import { Check } from '@lucide/svelte'
  import { t } from '@/i18n/index.svelte'

  interface Props {
    /** The step in progress, counted from 1. */
    value: number
    steps: StepEntry[]
    label: string
    /** Steps are taken in order: one cannot jump past the next one. */
    linear?: boolean
    orientation?: 'horizontal' | 'vertical'
    onchange?: (value: number) => void
  }

  let {
    value = $bindable(),
    steps,
    label,
    linear = true,
    orientation = 'horizontal',
    onchange,
  }: Props = $props()

  const id = $props.id()

  let root = $state<HTMLElement>()

  // Read by a screen reader each time the step changes.
  const announcement = $derived(
    value >= 1 && value <= steps.length
      ? t('controls.stepper.announce', { current: value, total: steps.length })
      : '',
  )

  function stateOf(step: number): 'active' | 'completed' | 'inactive' {
    if (step === value) return 'active'
    return step < value ? 'completed' : 'inactive'
  }

  /** In order, a step can be reached when it is done, in progress, or the next one. */
  function reachable(step: number): boolean {
    return !linear || step <= value + 1
  }

  function choose(step: number) {
    if (!reachable(step) || step === value) return
    value = step
    onchange?.(step)
  }

  /** The arrow keys of the orientation move to the previous or next step that can be reached, without looping. */
  function onKeydown(event: KeyboardEvent & { currentTarget: HTMLButtonElement }) {
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl'
    const keys =
      orientation === 'vertical'
        ? ['ArrowUp', 'ArrowDown']
        : rtl
          ? ['ArrowRight', 'ArrowLeft']
          : ['ArrowLeft', 'ArrowRight']
    const move = keys.indexOf(event.key)
    if (move === -1) return
    event.preventDefault()
    const triggers = [
      ...(root?.querySelectorAll<HTMLButtonElement>('[data-stepper-trigger]:not(:disabled)') ?? []),
    ]
    const index = triggers.indexOf(event.currentTarget)
    triggers[index + (move === 0 ? -1 : 1)]?.focus()
  }
</script>

<div
  bind:this={root}
  class="stepper"
  role="group"
  aria-label={label}
  data-orientation={orientation}
  data-linear={linear ? '' : undefined}
>
  <!-- First, so that the last step is the last child. -->
  <div class="stepper__announce" role="status" aria-live="polite" aria-atomic="true">
    {announcement}
  </div>
  {#each steps as step, index (index)}
    {@const number = index + 1}
    {@const status = stateOf(number)}
    {@const blocked = !reachable(number)}
    {@const current = number === value}
    <div
      class="stepper__item"
      aria-current={current ? 'true' : undefined}
      data-state={status}
      data-disabled={blocked ? '' : undefined}
      data-orientation={orientation}
    >
      <!-- The parts are spans: a button holds no heading and no paragraph. -->
      <button
        class="stepper__trigger"
        type="button"
        data-stepper-trigger
        data-state={status}
        data-disabled={blocked ? '' : undefined}
        data-orientation={orientation}
        disabled={blocked}
        tabindex={blocked ? -1 : 0}
        aria-current={current ? 'step' : undefined}
        aria-labelledby={step.description
          ? `${id}-${index}-title ${id}-${index}-description`
          : `${id}-${index}-title`}
        onclick={() => choose(number)}
        onkeydown={onKeydown}
      >
        <span class="stepper__indicator">
          {#if status === 'completed'}
            <Check size={14} strokeWidth={3} aria-hidden="true" />
          {:else}
            {number}
          {/if}
        </span>
        <span class="stepper__text">
          <span id="{id}-{index}-title" class="stepper__title">{step.title}</span>
          {#if step.description}
            <span id="{id}-{index}-description" class="stepper__description"
              >{step.description}</span
            >
          {/if}
        </span>
      </button>
      {#if index < steps.length - 1}
        <div class="stepper__separator" aria-hidden="true" data-orientation={orientation}></div>
      {/if}
    </div>
  {/each}
</div>

<style>
  .stepper {
    display: flex;
    container-type: inline-size;
    gap: 10px;
  }

  .stepper[data-orientation='vertical'] {
    flex-direction: column;
  }

  .stepper__item {
    display: flex;
    min-width: 0;
    align-items: center;
    gap: 10px;
  }

  /* Each step takes the room of its text, and the lines between them share the rest. */
  .stepper[data-orientation='horizontal'] .stepper__item:not(:last-child) {
    flex: 1 1 auto;
  }

  .stepper[data-orientation='vertical'] .stepper__item {
    flex-direction: column;
    align-items: flex-start;
  }

  .stepper__trigger {
    display: flex;
    min-width: 0;
    align-items: center;
    padding: 4px;
    border: 0;
    border-radius: var(--radius);
    background: transparent;
    color: hsl(var(--fg));
    gap: 10px;
    text-align: start;
  }

  .stepper__indicator {
    display: grid;
    width: 26px;
    height: 26px;
    flex: 0 0 auto;
    border: 1px solid hsl(var(--line));
    border-radius: 50%;
    background: hsl(var(--input) / 70%);
    color: hsl(var(--muted));
    font-size: 0.8rem;
    font-weight: 600;
    place-items: center;
    transition:
      background 0.15s ease-out,
      border-color 0.15s ease-out;
  }

  .stepper__item[data-state='active'] .stepper__indicator,
  .stepper__item[data-state='completed'] .stepper__indicator {
    border-color: hsl(var(--accent));
    background: hsl(var(--accent));
    color: hsl(var(--accent-fg));
  }

  .stepper__text {
    display: flex;
    min-width: 0;
    flex-direction: column;
  }

  .stepper__title {
    font-size: 0.88rem;
    font-weight: 500;
  }

  .stepper__item[data-state='inactive'] .stepper__title {
    color: hsl(var(--muted));
  }

  .stepper__description {
    color: hsl(var(--muted));
    font-size: 0.78rem;
  }

  .stepper__separator {
    background: hsl(var(--line));
    transition: background 0.15s ease-out;
  }

  .stepper__item[data-state='completed'] .stepper__separator {
    background: hsl(var(--accent));
  }

  .stepper[data-orientation='horizontal'] .stepper__separator {
    min-width: 16px;
    height: 2px;
    flex: 1;
  }

  .stepper[data-orientation='vertical'] .stepper__separator {
    width: 2px;
    height: 18px;
    margin-left: 16px;
  }

  /* Heard, not seen: it says which step is in progress when it changes. */
  .stepper__announce {
    position: absolute;
    margin: 0;
    opacity: 0;
    pointer-events: none;
    transform: translateX(-100%);
  }

  /* In a narrow place, a row of steps keeps the name of the step in progress
     and shows the others as their number alone. */
  @container (max-width: 480px) {
    .stepper[data-orientation='horizontal'] .stepper__description,
    .stepper[data-orientation='horizontal']
      .stepper__item:not([data-state='active'])
      .stepper__text {
      display: none;
    }
  }
</style>
