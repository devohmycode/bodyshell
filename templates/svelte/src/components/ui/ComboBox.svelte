<script lang="ts" module>
  export interface ComboOption {
    value: string
    label: string
    disabled?: boolean
  }
</script>

<script lang="ts">
  // A labelled field that searches a list of choices: typing narrows the list, the arrow keys move in it, Enter
  // picks, Escape closes it. A click on the field or its chevron opens the whole list.
  import { Check, ChevronsUpDown } from '@lucide/svelte'
  import { Combobox } from 'bits-ui'
  import { t } from '@/i18n/index.svelte'
  import './shared/field.css'
  import './shared/popup.css'

  interface Props {
    /** The value of the option chosen. */
    value: string | undefined
    options: ComboOption[]
    label: string
    placeholder?: string
    /** Shown when nothing matches what was typed. */
    emptyText?: string
    disabled?: boolean
    onchange?: (value: string | undefined) => void
  }

  let {
    value = $bindable(),
    options,
    label,
    placeholder,
    emptyText,
    disabled = false,
    onchange,
  }: Props = $props()

  const id = $props.id()

  let open = $state(false)
  let box = $state<HTMLElement | null>(null)
  /** What is typed to narrow the list; empty shows every option. */
  let search = $state('')

  const labelOf = (current: string | undefined) =>
    options.find((option) => option.value === current)?.label ?? ''

  /** The text in the field: what is typed, else the label of the option chosen (again when the value changes). */
  let text = $derived(labelOf(value))

  // Accents and case aside, as the Vue primitive compares.
  const fold = (source: string) =>
    source
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLowerCase()

  const shown = $derived(
    search ? options.filter((option) => fold(option.label).includes(fold(search))) : options,
  )

  function pick(next: string) {
    const chosen = next === '' ? undefined : next
    if (chosen === value) return
    value = chosen
    onchange?.(chosen)
  }

  function onOpenChange(next: boolean) {
    if (next) return
    // Closed: the field shows the option chosen again, and the whole list comes back.
    search = ''
    text = labelOf(value)
  }

  function onInput(event: Event & { currentTarget: HTMLInputElement }) {
    search = event.currentTarget.value
    text = event.currentTarget.value
  }
</script>

<div class="field">
  <label class="field__label" for={id}>{label}</label>
  <Combobox.Root
    type="single"
    value={value ?? ''}
    onValueChange={pick}
    bind:open
    {onOpenChange}
    inputValue={text}
    items={options}
    {disabled}
    allowDeselect={false}
  >
    <div bind:this={box} class="field__box combo__box">
      <Combobox.Input
        {id}
        class="field__input"
        placeholder={placeholder ?? t('controls.combo.placeholder')}
        oninput={onInput}
        onclick={() => {
          if (!disabled) open = true
        }}
      />
      <Combobox.Trigger class="combo__trigger" aria-label={t('controls.combo.showChoices')}>
        <ChevronsUpDown size={15} />
      </Combobox.Trigger>
    </div>
    <Combobox.Portal>
      <Combobox.Content class="popup popup--menu combo__list" customAnchor={box} sideOffset={6}>
        <Combobox.Viewport>
          {#each shown as option (option.value)}
            <Combobox.Item
              class="popup__item combo__item"
              value={option.value}
              label={option.label}
              disabled={option.disabled}
            >
              {#snippet children({ selected })}
                {option.label}
                {#if selected}
                  <span class="combo__check">
                    <Check size={14} strokeWidth={3} />
                  </span>
                {/if}
              {/snippet}
            </Combobox.Item>
          {:else}
            <div class="popup__empty">{emptyText ?? t('controls.combo.empty')}</div>
          {/each}
        </Combobox.Viewport>
      </Combobox.Content>
    </Combobox.Portal>
  </Combobox.Root>
</div>

<style>
  .combo__box {
    padding-right: 4px;
  }

  /* Global: the chevron and the list are drawn by bits-ui (the list in a portal), outside this component. */
  :global(.combo__trigger) {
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
  }

  :global(.combo__trigger:hover:not(:disabled)) {
    background: hsl(var(--fg) / 10%);
  }

  :global(.combo__list) {
    width: var(--bits-combobox-anchor-width);
    max-height: min(280px, var(--bits-combobox-content-available-height));
    overflow: auto;
  }

  :global(.combo__item) {
    justify-content: space-between;
  }

  .combo__check {
    display: inline-flex;
    color: hsl(var(--accent));
  }
</style>
