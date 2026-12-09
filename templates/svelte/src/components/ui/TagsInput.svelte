<script lang="ts">
  // A labelled field of words (tags). Enter, a comma, a paste or leaving the field adds the word typed; with the
  // caret at the start, Backspace or Left picks the last tag, the arrows move between tags, Backspace or Delete
  // removes the one picked.
  import { X } from '@lucide/svelte'
  import { t } from '@/i18n/index.svelte'
  import './shared/field.css'

  interface Props {
    value: string[]
    label: string
    placeholder?: string
    hint?: string
    /** The most tags that can be entered. */
    max?: number
    disabled?: boolean
    onchange?: (value: string[]) => void
  }

  let {
    value = $bindable(),
    label,
    placeholder,
    hint,
    max,
    disabled = false,
    onchange,
  }: Props = $props()

  const id = $props.id()
  const DELIMITER = ','

  let input = $state<HTMLInputElement | null>(null)
  /** The tag picked with the keyboard, by its index; null when the caret is in the field. */
  let selected = $state<number | null>(null)

  function update(next: string[]) {
    value = next
    onchange?.(next)
  }

  /** Adds a tag, unless it is empty, already there, or one too many; says whether it was added. */
  function add(text: string): boolean {
    const tag = text.trim()
    if (!tag || value.includes(tag) || (max !== undefined && value.length >= max)) return false
    update([...value, tag])
    return true
  }

  function remove(index: number) {
    update(value.filter((_, position) => position !== index))
  }

  /** Adds what is typed and empties the field when it was added. */
  function addTyped(field: HTMLInputElement) {
    if (field.value && add(field.value)) field.value = ''
  }

  function onKeydown(event: KeyboardEvent & { currentTarget: HTMLInputElement }) {
    if (event.isComposing) return
    const field = event.currentTarget
    const last = value.length - 1
    const atStart = field.selectionStart === 0 && field.selectionEnd === 0

    switch (event.key) {
      case 'Enter':
        if (!field.value) return
        event.preventDefault()
        addTyped(field)
        return
      case 'Backspace':
      case 'Delete':
        if (!atStart || last < 0) return
        if (selected !== null) {
          const index = selected
          remove(index)
          // The next tag is picked, or the one before when the last was removed.
          selected = value.length === 0 ? null : Math.min(index, value.length - 1)
          event.preventDefault()
        } else if (event.key === 'Backspace') {
          selected = last
          event.preventDefault()
        }
        return
      case 'ArrowLeft':
      case 'ArrowRight':
      case 'Home':
      case 'End': {
        if (!atStart || last < 0) return
        const forward = event.key === 'ArrowRight'
        if (selected === null) {
          if (event.key !== 'ArrowLeft') return
          selected = last
        } else if (forward && selected === last) selected = null
        else if (event.key === 'Home') selected = 0
        else if (event.key === 'End') selected = last
        else selected = Math.max(0, selected + (forward ? 1 : -1))
        event.preventDefault()
        return
      }
      case 'ArrowUp':
      case 'ArrowDown':
        if (selected !== null) event.preventDefault()
        return
      default:
        selected = null
    }
  }

  // A comma typed (or put in by a phone keyboard) adds what comes before it.
  function onInput(event: Event & { currentTarget: HTMLInputElement }) {
    const field = event.currentTarget
    if (!field.value.includes(DELIMITER)) return
    field.value = field.value.replaceAll(DELIMITER, '')
    addTyped(field)
  }

  // A paste adds each word of it, split at the commas.
  function onPaste(event: ClipboardEvent) {
    const text = event.clipboardData?.getData('text')
    if (!text) return
    event.preventDefault()
    for (const part of text.split(DELIMITER)) add(part)
  }

  function onBlur(event: FocusEvent & { currentTarget: HTMLInputElement }) {
    selected = null
    addTyped(event.currentTarget)
  }

  // A click in the box, beside the tags, puts the caret in the field.
  function onBoxClick(event: MouseEvent) {
    if (event.target === event.currentTarget) input?.focus()
  }

  function onDelete(index: number) {
    remove(index)
    selected = null
    input?.focus()
  }
</script>

<div class="field">
  <label class="field__label" for={id}>{label}</label>
  <!-- A click beside the tags only moves the caret to the field, which the keyboard reaches by itself. -->
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div class="field__box tags" data-disabled={disabled ? '' : undefined} onclick={onBoxClick}>
    {#each value as tag, index (tag)}
      <span
        class="tags__item"
        data-state={selected === index ? 'active' : 'inactive'}
        aria-current={selected === index ? 'true' : undefined}
      >
        <span class="tags__text">{tag}</span>
        <button
          class="tags__delete"
          type="button"
          tabindex="-1"
          aria-label={t('controls.tags.remove', { tag })}
          {disabled}
          onclick={() => onDelete(index)}
        >
          <X size={12} />
        </button>
      </span>
    {/each}
    <input
      {id}
      bind:this={input}
      class="field__input tags__input"
      type="text"
      autocomplete="off"
      {placeholder}
      {disabled}
      aria-describedby={hint ? `${id}-note` : undefined}
      onkeydown={onKeydown}
      oninput={onInput}
      onpaste={onPaste}
      onblur={onBlur}
    />
  </div>
  {#if hint}
    <p id="{id}-note" class="field__note">{hint}</p>
  {/if}
</div>

<style>
  .tags {
    height: auto;
    min-height: 34px;
    flex-wrap: wrap;
    padding: 4px 6px;
    gap: 5px;
  }

  .tags__item {
    display: inline-flex;
    height: 24px;
    align-items: center;
    padding: 0 3px 0 9px;
    border-radius: var(--radius-sm);
    background: hsl(var(--fg) / 10%);
    color: hsl(var(--fg));
    font-size: 0.82rem;
    gap: 3px;
  }

  .tags__item[data-state='active'] {
    outline: 2px solid hsl(var(--accent) / 70%);
    outline-offset: 1px;
  }

  .tags__delete {
    display: grid;
    width: 18px;
    height: 18px;
    padding: 0;
    border: 0;
    border-radius: 4px;
    background: transparent;
    color: hsl(var(--muted));
    place-items: center;
  }

  .tags__delete:hover {
    background: hsl(var(--fg) / 12%);
    color: hsl(var(--fg));
  }

  .tags__input {
    min-width: 90px;
    height: 24px;
    padding: 0 4px;
  }
</style>
