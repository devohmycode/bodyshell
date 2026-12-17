<script lang="ts" module>
  import type { LucideIcon } from '@lucide/svelte'

  export interface ListItem {
    value: string
    label: string
    /** A second line under the label. */
    description?: string
    icon?: LucideIcon
    disabled?: boolean
  }
</script>

<script lang="ts">
  // A list of items to pick from: one, or several with `multiple`. The arrow keys, Page Up and Down, Home and
  // End move in it, typing the first letters of an item goes to it, Space selects; Enter or a double click
  // opens the item (`onopen`). The selection shows in the accent colour.
  import { Check } from '@lucide/svelte'
  import type { Snippet } from 'svelte'
  import { t } from '@/i18n/index.svelte'

  interface Props {
    items: ListItem[]
    /** The values selected: one at most, unless `multiple`. */
    value?: string[]
    /** Names the list for screen readers. */
    label: string
    /** Lets several items be selected: Space or a click toggles one, Shift extends from the last one. */
    multiple?: boolean
    disabled?: boolean
    /** Past this height (any CSS length), the list scrolls. */
    maxHeight?: string
    emptyText?: string
    onchange?: (value: string[]) => void
    /** Enter or a double click on an item. */
    onopen?: (item: ListItem) => void
    /** Draws an item; without it, its icon, its label and its description. */
    row?: Snippet<[ListItem, { selected: boolean }]>
  }

  let {
    items,
    value = $bindable([]),
    label,
    multiple = false,
    disabled = false,
    maxHeight,
    emptyText,
    onchange,
    onopen,
    row,
  }: Props = $props()

  const id = $props.id()

  // The item under the keyboard's cursor, and the one a Shift range starts from.
  let active = $state<string | null>(null)
  let anchor: string | null = null
  // What was typed lately, to go to the item that starts with it.
  let typed = ''
  let typedAt = 0
  let element = $state<HTMLUListElement>()

  const enabled = $derived(items.filter((item) => !item.disabled))
  const activeIndex = $derived(items.findIndex((item) => item.value === active && !item.disabled))

  const optionId = (index: number) => `${id}-item-${index}`

  // Keeps the item under the cursor in sight when the list scrolls.
  $effect(() => {
    if (activeIndex >= 0)
      document.getElementById(optionId(activeIndex))?.scrollIntoView({ block: 'nearest' })
  })

  function commit(next: string[]) {
    if (next.length === value.length && next.every((v) => value.includes(v))) return
    value = next
    onchange?.(next)
  }

  function select(item: ListItem, how: 'only' | 'toggle' | 'range') {
    if (disabled || item.disabled) return
    if (!multiple || how === 'only') {
      anchor = item.value
      commit([item.value])
    } else if (how === 'toggle') {
      anchor = item.value
      const chosen = new Set(value)
      if (chosen.has(item.value)) chosen.delete(item.value)
      else chosen.add(item.value)
      commit(items.filter((entry) => chosen.has(entry.value)).map((entry) => entry.value))
    } else {
      const from = items.findIndex((entry) => entry.value === anchor)
      const to = items.indexOf(item)
      if (from < 0) return select(item, 'toggle')
      const [start, end] = from < to ? [from, to] : [to, from]
      commit(
        items
          .slice(start, end + 1)
          .filter((entry) => !entry.disabled)
          .map((entry) => entry.value),
      )
    }
  }

  // Moving selects with it in a single list; in a multiple one it only moves, unless Shift is held.
  function moveTo(item: ListItem | undefined, extend = false) {
    if (!item) return
    active = item.value
    if (!multiple) select(item, 'only')
    else if (extend) select(item, 'range')
  }

  function goToTyped(key: string) {
    const now = performance.now()
    typed = now - typedAt > 700 ? key : typed + key
    typedAt = now
    const query = typed.toLocaleLowerCase()
    // The same letter again goes to the next item that starts with it.
    const repeated = [...query].every((letter) => letter === query[0])
    const needle = repeated ? query[0] : query
    const current = enabled.findIndex((item) => item.value === active)
    const from = repeated || current < 0 ? current + 1 : current
    const ordered = [...enabled.slice(from), ...enabled.slice(0, from)]
    moveTo(ordered.find((item) => item.label.toLocaleLowerCase().startsWith(needle)))
  }

  function pageSize() {
    const option = element?.querySelector<HTMLElement>('[role="option"]')
    return option && element
      ? Math.max(1, Math.floor(element.clientHeight / option.offsetHeight))
      : 10
  }

  function onkeydown(event: KeyboardEvent) {
    if (disabled || enabled.length === 0) return
    const current = enabled.findIndex((item) => item.value === active)
    const at = (index: number) => enabled[Math.min(Math.max(index, 0), enabled.length - 1)]
    const typing = performance.now() - typedAt < 700 && typed !== ''
    let target: ListItem | undefined
    switch (event.key) {
      case 'ArrowDown':
        target = current < 0 ? enabled[0] : at(current + 1)
        break
      case 'ArrowUp':
        target = current < 0 ? enabled[0] : at(current - 1)
        break
      case 'PageDown':
        target = at(current + pageSize())
        break
      case 'PageUp':
        target = at(current - pageSize())
        break
      case 'Home':
        target = enabled[0]
        break
      case 'End':
        target = enabled.at(-1)
        break
      case 'Enter':
        if (current >= 0) {
          event.preventDefault()
          onopen?.(enabled[current]!)
        }
        return
      default:
        if (event.key === ' ' && !typing) {
          event.preventDefault()
          if (current >= 0) select(enabled[current]!, multiple ? 'toggle' : 'only')
          else moveTo(enabled[0])
          return
        }
        if (multiple && event.key.toLowerCase() === 'a' && (event.ctrlKey || event.metaKey)) {
          event.preventDefault()
          commit(enabled.map((item) => item.value))
          return
        }
        if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
          event.preventDefault()
          goToTyped(event.key)
        }
        return
    }
    event.preventDefault()
    moveTo(target, event.shiftKey)
  }

  // The keyboard's cursor starts on the first item selected, or on the first item.
  function onfocus() {
    if (activeIndex >= 0) return
    active = (enabled.find((item) => value.includes(item.value)) ?? enabled[0])?.value ?? null
  }

  function itemAt(event: MouseEvent): ListItem | undefined {
    const option = (event.target as Element).closest<HTMLElement>('[role="option"]')
    const item = option ? items[Number(option.dataset.index)] : undefined
    return item && !item.disabled && !disabled ? item : undefined
  }

  function onclick(event: MouseEvent) {
    const item = itemAt(event)
    if (!item) return
    active = item.value
    // The second click of a double click opens the item: it does not toggle it back.
    if (event.detail > 1) return
    select(item, !multiple ? 'only' : event.shiftKey ? 'range' : 'toggle')
  }

  // The item opened stays selected, even when the first click of the double click toggled it off.
  function ondblclick(event: MouseEvent) {
    const item = itemAt(event)
    if (!item) return
    if (!value.includes(item.value)) select(item, 'toggle')
    onopen?.(item)
  }
</script>

<ul
  bind:this={element}
  class="list"
  role="listbox"
  tabindex={disabled ? undefined : 0}
  aria-label={label}
  aria-multiselectable={multiple || undefined}
  aria-disabled={disabled || undefined}
  aria-activedescendant={activeIndex >= 0 ? optionId(activeIndex) : undefined}
  style:max-height={maxHeight}
  {onkeydown}
  {onfocus}
  {onclick}
  {ondblclick}
>
  {#each items as item, index (item.value)}
    {@const selected = value.includes(item.value)}
    <li
      id={optionId(index)}
      class="list__item"
      class:list__item--active={index === activeIndex}
      role="option"
      aria-selected={selected}
      aria-disabled={item.disabled || undefined}
      aria-labelledby={row ? undefined : `${optionId(index)}-label`}
      aria-describedby={!row && item.description ? `${optionId(index)}-note` : undefined}
      data-index={index}
    >
      {#if row}
        {@render row(item, { selected })}
      {:else}
        {#if item.icon}
          <item.icon size={16} aria-hidden="true" />
        {/if}
        <span class="list__text">
          <span id="{optionId(index)}-label" class="list__label">{item.label}</span>
          {#if item.description}
            <span id="{optionId(index)}-note" class="list__description">{item.description}</span>
          {/if}
        </span>
      {/if}
      {#if multiple}
        <span class="list__check" aria-hidden="true">
          {#if selected}
            <Check size={15} />
          {/if}
        </span>
      {/if}
    </li>
  {/each}
  {#if items.length === 0}
    <li class="list__empty" role="option" aria-disabled="true" aria-selected="false">
      {emptyText ?? t('controls.list.empty')}
    </li>
  {/if}
</ul>

<style>
  .list {
    display: flex;
    flex-direction: column;
    padding: 4px;
    border: 1px solid hsl(var(--line));
    margin: 0;
    border-radius: var(--radius);
    background: hsl(var(--input) / 70%);
    gap: 2px;
    list-style: none;
    outline: none;
    /* No `overscroll-behavior: contain`: Chromium then keeps the wheel even from a list that does not overflow,
       and the page stops scrolling under the pointer. */
    overflow-y: auto;
  }

  .list:focus-visible {
    border-color: hsl(var(--accent) / 70%);
  }

  .list[aria-disabled='true'] {
    opacity: 0.45;
  }

  .list__item {
    position: relative;
    display: flex;
    min-height: 34px;
    flex: 0 0 auto;
    align-items: center;
    padding: 6px 10px;
    border-radius: var(--radius-sm);
    color: hsl(var(--fg));
    cursor: default;
    font-size: 0.9rem;
    gap: 10px;
    user-select: none;
  }

  .list__item :global(svg) {
    flex: 0 0 auto;
    color: hsl(var(--icon));
  }

  .list:not([aria-disabled='true']) .list__item:not([aria-disabled='true']):hover {
    background: hsl(var(--fg) / 6%);
  }

  /* The selection: an accent tint and an accent bar at the start. */
  .list .list__item[aria-selected='true'] {
    background: hsl(var(--accent) / 18%);
  }

  .list__item[aria-selected='true']::before {
    position: absolute;
    top: 7px;
    bottom: 7px;
    left: 0;
    width: 3px;
    border-radius: 2px;
    background: hsl(var(--accent));
    content: '';
  }

  .list__item[aria-selected='true'] :global(svg) {
    color: hsl(var(--accent));
  }

  .list:focus-visible .list__item--active {
    outline: 2px solid hsl(var(--accent) / 70%);
    outline-offset: -2px;
  }

  .list__item[aria-disabled='true'] {
    opacity: 0.45;
  }

  .list__text {
    display: flex;
    min-width: 0;
    flex: 1;
    flex-direction: column;
    gap: 1px;
  }

  .list__label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .list__description {
    color: hsl(var(--muted));
    font-size: 0.8rem;
  }

  .list__check {
    display: grid;
    width: 16px;
    flex: 0 0 auto;
    margin-left: auto;
    place-items: center;
  }

  .list__empty {
    padding: 14px 10px;
    color: hsl(var(--muted));
    font-size: 0.86rem;
    text-align: center;
  }
</style>
