<script lang="ts">
  // A labelled number field with − and + buttons, written in the format of the language (or `formatOptions`,
  // e.g. a percentage). Up and Down step the value, Page Up and Page Down by ten steps, Home and End go to the
  // bounds, Enter or leaving the field takes what was typed; the wheel steps it while it has the focus.
  import { Minus, Plus } from '@lucide/svelte'
  import { currentLanguage, t } from '@/i18n/index.svelte'
  import './shared/field.css'

  interface Props {
    value: number
    label: string
    min?: number
    max?: number
    step?: number
    /** How the number is written, for instance `{ style: 'percent' }`. */
    formatOptions?: Intl.NumberFormatOptions
    /** The language whose number format is used. */
    locale?: string
    hint?: string
    disabled?: boolean
    onchange?: (value: number) => void
  }

  let {
    value = $bindable(),
    label,
    min,
    max,
    step = 1,
    formatOptions,
    locale,
    hint,
    disabled = false,
    onchange,
  }: Props = $props()

  const id = $props.id()

  let input = $state<HTMLInputElement | null>(null)
  /** What is typed and not yet taken; null shows the value. */
  let draft = $state<string | null>(null)

  const formatter = $derived(new Intl.NumberFormat(locale ?? currentLanguage(), formatOptions))

  // The marks of the format: its decimal and group separators, and every character it can write.
  const marks = $derived.by(() => {
    const parts = formatter.formatToParts(-12345.6)
    const decimal = parts.find((part) => part.type === 'decimal')?.value ?? '.'
    const group = parts.find((part) => part.type === 'group')?.value ?? ','
    const allowed = new Set(`0123456789-+\u2212.,${parts.map((part) => part.value).join('')}`)
    return { decimal, group, allowed }
  })

  const text = $derived(draft ?? (Number.isFinite(value) ? formatter.format(value) : ''))
  const atMin = $derived(min !== undefined && value <= min)
  const atMax = $derived(max !== undefined && value >= max)
  const decimals = $derived((String(step).split('.')[1] ?? '').length)

  /** The number written in `source`, or NaN. A percentage is read in hundredths, with or without its sign. */
  function parse(source: string): number {
    const { decimal, group } = marks
    // A dot is kept as a decimal mark where it is not the group mark: 1.5 still reads 1.5 in French.
    const clean = source
      .replaceAll(group, '')
      .replaceAll(decimal, '.')
      .replace(/\u2212/g, '-')
      .replace(/[^\d.-]/g, '')
    if (!/\d/.test(clean)) return Number.NaN
    const number = Number.parseFloat(clean)
    return formatOptions?.style === 'percent' ? number / 100 : number
  }

  /** `number` brought onto the steps counted from `min`, kept within the bounds. */
  function settle(number: number): number {
    const base = min ?? 0
    let next = base + Math.round((number - base) / step) * step
    if (max !== undefined && next > max) next = max
    if (min !== undefined && next < min) next = min
    return Number(next.toFixed(Math.max(decimals, 10)))
  }

  function set(next: number) {
    draft = null
    if (next === value) return
    value = next
    onchange?.(next)
  }

  /** Takes what was typed; something unreadable gives the value back. */
  function commit() {
    if (draft === null) return
    const number = parse(draft)
    if (Number.isNaN(number)) draft = null
    else set(settle(number))
  }

  /** Moves `count` steps up (or down when negative), from what is typed if it reads as a number. */
  function stepBy(count: number) {
    if (disabled) return
    const typed = draft === null ? value : parse(draft)
    if (!Number.isFinite(typed)) set(min ?? 0)
    else set(settle(typed + count * step))
  }

  function onKeydown(event: KeyboardEvent) {
    if (event.isComposing) return
    switch (event.key) {
      case 'ArrowUp':
        stepBy(1)
        break
      case 'ArrowDown':
        stepBy(-1)
        break
      case 'PageUp':
        stepBy(10)
        break
      case 'PageDown':
        stepBy(-10)
        break
      case 'Home':
        if (min === undefined) return
        set(min)
        break
      case 'End':
        if (max === undefined) return
        set(max)
        break
      case 'Enter':
        commit()
        break
      default:
        return
    }
    event.preventDefault()
  }

  // Refuses a character that cannot be part of a number in this format (a letter, say).
  function onBeforeInput(event: InputEvent) {
    const typed = event.data
    if (!typed) return
    if ([...typed].some((char) => !marks.allowed.has(char) && !/\s/.test(char)))
      event.preventDefault()
  }

  // The wheel steps the value only while the field has the focus, so that it does not catch a page scroll.
  function wheel(node: HTMLInputElement) {
    const onWheel = (event: WheelEvent) => {
      if (document.activeElement !== node || event.deltaY === 0) return
      event.preventDefault()
      stepBy(event.deltaY < 0 ? 1 : -1)
    }
    node.addEventListener('wheel', onWheel, { passive: false })
    return () => node.removeEventListener('wheel', onWheel)
  }

  // A button steps once when pressed, then again and again while it is held. It leaves the focus in the field.
  let repeat: number | undefined

  function stopRepeat() {
    window.clearTimeout(repeat)
    repeat = undefined
  }

  function press(event: PointerEvent, direction: 1 | -1) {
    if (event.button !== 0 || disabled) return
    event.preventDefault()
    input?.focus()
    stepBy(direction)
    const again = (delay: number) => {
      repeat = window.setTimeout(() => {
        if ((direction > 0 && atMax) || (direction < 0 && atMin)) return stopRepeat()
        stepBy(direction)
        again(60)
      }, delay)
    }
    stopRepeat()
    again(400)
  }

  // A click that no pointer made (a screen reader's, say) steps once.
  function onButtonClick(event: MouseEvent, direction: 1 | -1) {
    if (event.detail === 0) stepBy(direction)
  }

  $effect(() => stopRepeat)
</script>

<div class="field">
  <label class="field__label" for={id}>{label}</label>
  <div class="field__box number">
    <button
      class="number__step"
      type="button"
      tabindex="-1"
      aria-label={t('controls.number.decrease')}
      disabled={disabled || atMin}
      onmousedown={(event) => event.preventDefault()}
      onpointerdown={(event) => press(event, -1)}
      onpointerup={stopRepeat}
      onpointerleave={stopRepeat}
      onpointercancel={stopRepeat}
      onclick={(event) => onButtonClick(event, -1)}
    >
      <Minus size={14} />
    </button>
    <input
      {id}
      bind:this={input}
      class="field__input number__input"
      type="text"
      role="spinbutton"
      inputmode={decimals > 0 || formatOptions?.style === 'percent' ? 'decimal' : 'numeric'}
      autocomplete="off"
      autocorrect="off"
      spellcheck="false"
      value={text}
      {disabled}
      aria-valuenow={Number.isFinite(value) ? value : undefined}
      aria-valuetext={text || undefined}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-describedby={hint ? `${id}-note` : undefined}
      onbeforeinput={onBeforeInput}
      oninput={(event) => (draft = event.currentTarget.value)}
      onkeydown={onKeydown}
      onblur={commit}
      {@attach wheel}
    />
    <button
      class="number__step"
      type="button"
      tabindex="-1"
      aria-label={t('controls.number.increase')}
      disabled={disabled || atMax}
      onmousedown={(event) => event.preventDefault()}
      onpointerdown={(event) => press(event, 1)}
      onpointerup={stopRepeat}
      onpointerleave={stopRepeat}
      onpointercancel={stopRepeat}
      onclick={(event) => onButtonClick(event, 1)}
    >
      <Plus size={14} />
    </button>
  </div>
  {#if hint}
    <p id="{id}-note" class="field__note">{hint}</p>
  {/if}
</div>

<style>
  .number {
    padding: 0 3px;
    gap: 2px;
  }

  .number__input {
    text-align: center;
    font-variant-numeric: tabular-nums;
  }

  .number__step {
    display: grid;
    width: 26px;
    height: 26px;
    flex: 0 0 auto;
    padding: 0;
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    color: hsl(var(--icon));
    place-items: center;
    transition: background 0.15s ease-out;
  }

  .number__step:hover:not(:disabled) {
    background: hsl(var(--fg) / 10%);
    color: hsl(var(--fg));
  }
</style>
