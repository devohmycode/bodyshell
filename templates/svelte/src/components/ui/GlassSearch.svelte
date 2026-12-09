<script lang="ts" module>
  import type { LucideIcon } from '@lucide/svelte'

  /** A result of a GlassSearch: its name and a line under it. */
  export interface GlassSearchItem {
    readonly label: string
    readonly description?: string
  }

  /** A place to search in: its name and icon (its droplet), and what it holds. */
  export interface GlassSearchLayer {
    readonly value: string
    readonly label: string
    readonly icon: LucideIcon
    readonly items: readonly GlassSearchItem[]
  }
</script>

<script lang="ts">
  // A search field of liquid glass on a GlassStage. Left empty under the pointer or the focus for 2 s, it lets
  // its layers out of its end as a chain of droplets (press one to search only there); typing melts them back
  // and the field grows down into its results. Up and down move through the results, Enter opens one, Escape
  // clears the text, then the layer. Values from the liquid-glass kit (glass-search.tsx, BUD in engine.ts).
  import { Search } from '@lucide/svelte'
  import { onMount, untrack } from 'svelte'
  import { useGlassStage } from './GlassStage.svelte'
  import { SearchPart } from './shared/glass/parts/search'

  interface Row {
    readonly label: string
    readonly description: string | undefined
    readonly layer: GlassSearchLayer
    readonly rank: number
  }

  interface Found {
    readonly rows: readonly Row[]
    readonly chips: readonly GlassSearchLayer[]
  }

  interface Props {
    layers: readonly GlassSearchLayer[]
    /** The field's accessible name. */
    label: string
    placeholder?: string
    /** The results' accessible name. */
    resultsLabel: string
    /** What shows when nothing matches. */
    emptyText: string
    /** A result was opened (Enter, or a press on it). */
    onrun?: (item: GlassSearchItem, layer: GlassSearchLayer) => void
  }

  let { layers, label, placeholder, resultsLabel, emptyText, onrun }: Props = $props()

  /** Text without its accents and case, to compare. */
  const fold = (text: string) =>
    text.normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i').toLowerCase()

  const stage = useGlassStage()
  let root = $state<HTMLDivElement | null>(null)
  let host = $state<HTMLDivElement | null>(null)
  let row = $state<HTMLDivElement | null>(null)
  let body = $state<HTMLDivElement | null>(null)
  let drops = $state<HTMLDivElement | null>(null)
  let input = $state<HTMLInputElement | null>(null)
  let query = $state('')
  let layerValue = $state<string | null>(null)
  let hi = $state(0)
  const id = $props.id()
  const layer = $derived(layers.find((entry) => entry.value === layerValue) ?? null)
  const q = $derived(fold(query.trim()))
  const open = $derived(q !== '' || layer !== null)
  // A plain object, never a reactive one: the stage moves it every frame.
  let part: SearchPart | null = null

  const found: Found = $derived.by(() => {
    const rows: Row[] = []
    const chosen = layer
    for (const place of chosen ? [chosen] : layers) {
      for (const item of place.items) {
        const f = fold(item.label)
        const rank = !q
          ? chosen
            ? 1
            : 0
          : f.startsWith(q)
            ? 5
            : f.split(/\s+/).some((word) => word.startsWith(q))
              ? 4
              : f.includes(q)
                ? 3
                : 0
        if (rank)
          rows.push({ label: item.label, description: item.description, layer: place, rank })
      }
    }
    rows.sort((a, b) => b.rank - a.rank)
    const answered = [...new Set(rows.map((entry) => entry.layer))]
    return {
      rows: rows.slice(0, chosen ? 6 : 3),
      chips: !chosen && answered.length >= 2 ? answered : [],
    }
  })

  // Closing, the field keeps showing what it showed while it shrinks.
  let kept: Found = { rows: [], chips: [] }
  const shown = $derived.by(() => {
    if (open) kept = found
    return open ? found : kept
  })
  const rows = $derived(shown.rows)
  const chips = $derived(shown.chips)

  /** The part learns what the field holds: no text, a layer chosen, results shown. */
  function tell() {
    if (!part) return
    part.empty = query === ''
    part.layered = layer !== null
    part.open = open
    part.arm()
  }

  onMount(() => {
    if (!root || !host || !row || !body || !drops || !input) return
    const made = new SearchPart(stage, { root, host, row, body, drops, input })
    part = made
    const remove = stage.add(made)
    tell()
    made.resize()
    return () => {
      remove()
      made.dispose()
      part = null
    }
  })

  $effect(() => {
    void [query, layer, open]
    untrack(tell)
  })

  // The droplets follow the layers.
  $effect(() => {
    void layers.length
    untrack(() => part?.resize())
  })

  function pick(next: GlassSearchLayer | null) {
    layerValue = next?.value ?? null
    query = ''
    hi = 0
    input?.focus()
  }

  function run(index: number) {
    const chosen = rows[index]
    if (!chosen) return
    query = ''
    layerValue = null
    hi = 0
    onrun?.(
      {
        label: chosen.label,
        ...(chosen.description === undefined ? {} : { description: chosen.description }),
      },
      chosen.layer,
    )
  }

  function typed(event: Event & { currentTarget: EventTarget & HTMLInputElement }) {
    query = event.currentTarget.value
    hi = 0
  }

  function keys(event: KeyboardEvent) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (!rows.length) return
      event.preventDefault()
      hi = (hi + (event.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length
    } else if (event.key === 'Enter') {
      event.preventDefault()
      run(hi)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      if (query) query = ''
      else if (layer) pick(null)
    } else if (event.key === 'Backspace' && !query && layer) {
      pick(null)
    }
  }
</script>

<div bind:this={root} class="glass-search" data-slot="glass-search" data-glass-skip="">
  <div bind:this={host} class="glass-search__host">
    <div bind:this={row} class="glass-search__row">
      <Search aria-hidden="true" />
      {#if layer}
        <span class="glass-search__layer">
          <layer.icon aria-hidden="true" />
          {layer.label}
        </span>
      {/if}
      <input
        bind:this={input}
        class="glass-search__input"
        type="text"
        value={query}
        {placeholder}
        aria-label={label}
        role="combobox"
        aria-expanded={open}
        aria-controls="{id}-list"
        aria-autocomplete="list"
        aria-activedescendant={open && rows.length ? `${id}-o${hi}` : undefined}
        autocomplete="off"
        enterkeyhint="search"
        oninput={typed}
        onkeydown={keys}
      />
    </div>
    <div aria-hidden={!open} inert={!open}>
      <div bind:this={body}>
        <div class="glass-search__line"></div>
        {#if chips.length}
          <div class="glass-search__chips">
            {#each chips as chip (chip.value)}
              <button
                type="button"
                class="glass-search__chip"
                data-glass-chip=""
                onclick={() => pick(chip)}
              >
                <chip.icon aria-hidden="true" />
                {chip.label}
              </button>
            {/each}
          </div>
        {/if}
        <div
          id="{id}-list"
          class="glass-search__results"
          role="listbox"
          aria-label={resultsLabel}
          hidden={!rows.length}
        >
          {#each rows as entry, index (`${entry.layer.value}-${entry.label}`)}
            <!-- The field keeps the focus and points at the result it highlights (aria-activedescendant); its keys move -->
            <!-- through the results and open one (up, down, Enter): this click is the pointer's way. -->
            <!-- svelte-ignore a11y_click_events_have_key_events, a11y_interactive_supports_focus -->
            <div
              id="{id}-o{index}"
              class="glass-search__result"
              role="option"
              aria-selected={index === hi}
              onclick={() => run(index)}
            >
              <span class="glass-search__result-icon"><entry.layer.icon aria-hidden="true" /></span>
              <span class="glass-search__result-text">
                <span class="glass-search__result-label">{entry.label}</span>
                {#if entry.description}
                  <span class="glass-search__result-description">{entry.description}</span>
                {/if}
              </span>
              {#if !layer}
                <span class="glass-search__result-layer">{entry.layer.label}</span>
              {/if}
            </div>
          {/each}
        </div>
        {#if !rows.length}
          <p class="glass-search__empty">{emptyText}</p>
        {/if}
      </div>
    </div>
  </div>
  <div bind:this={drops} class="glass-search__drops">
    {#each layers.slice(0, 4) as entry (entry.value)}
      <button
        type="button"
        class="glass-search__drop"
        aria-label={entry.label}
        title={entry.label}
        aria-hidden="true"
        tabindex="-1"
        style="opacity: 0"
        onclick={() => pick(entry)}
      >
        <entry.icon aria-hidden="true" />
      </button>
    {/each}
  </div>
</div>

<style>
  .glass-search {
    position: relative;
    z-index: 2;
    width: min(400px, 100% - 32px);
    height: 48px;
  }

  .glass-search__host {
    position: absolute;
    top: 0;
    right: 0;
    left: 0;
    overflow: hidden;
    height: 48px;
    border-radius: 24px;
    color: hsl(var(--fg));
  }

  .glass-search__host:has(.glass-search__input:focus-visible) {
    outline: 2px solid hsl(var(--accent) / 70%);
    outline-offset: 2px;
  }

  :global([data-glass='css']) .glass-search__host {
    background: hsl(var(--bg) / 75%);
    box-shadow: 0 0 0 1px hsl(var(--fg) / 15%);
  }

  :global([data-glass='wait']) .glass-search__host {
    background: hsl(var(--bg) / 75%);
  }

  .glass-search__row {
    display: flex;
    height: 48px;
    align-items: center;
    padding-right: 14px;
    padding-left: 16px;
    gap: 10px;
    transition: padding 248ms cubic-bezier(0.2, 0.8, 0.2, 1);
  }

  /* While the droplets are out, the field makes room for them (the part sets --out). */
  .glass-search__row:global([data-out]) {
    padding-right: var(--out);
    transition-duration: 500ms;
  }

  .glass-search__row > :global(svg) {
    width: 18px;
    height: 18px;
    flex-shrink: 0;
    color: hsl(var(--muted));
  }

  .glass-search__layer,
  .glass-search__chip {
    display: inline-flex;
    height: 28px;
    flex-shrink: 0;
    align-items: center;
    padding: 0 10px 0 8px;
    border-radius: 999px;
    background: hsl(var(--fg) / 10%);
    font-size: 13px;
    font-weight: 500;
    gap: 6px;
    line-height: 1;
    white-space: nowrap;
  }

  .glass-search__layer :global(svg),
  .glass-search__chip :global(svg) {
    width: 14px;
    height: 14px;
  }

  .glass-search__input {
    min-width: 0;
    height: 100%;
    flex: 1;
    padding: 0;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    font-size: 1rem;
    font-weight: 500;
    outline: none;
  }

  .glass-search__input::placeholder {
    color: hsl(var(--muted));
  }

  .glass-search__line {
    height: 1px;
    margin: 0 16px;
    background: hsl(var(--fg) / 10%);
  }

  .glass-search__chips {
    display: flex;
    overflow-x: auto;
    padding: 10px 12px 0;
    gap: 6px;
  }

  .glass-search__chip {
    border: 0;
    color: inherit;
    cursor: pointer;
    font-family: inherit;
    outline: none;
  }

  .glass-search__chip:focus-visible,
  .glass-search__drop:focus-visible {
    outline: 2px solid hsl(var(--accent) / 70%);
    outline-offset: 2px;
  }

  .glass-search__results {
    display: flex;
    flex-direction: column;
    padding: 6px;
  }

  .glass-search__results[hidden] {
    display: none;
  }

  .glass-search__result {
    display: flex;
    min-height: 44px;
    align-items: center;
    padding: 6px 10px;
    border-radius: 16px;
    cursor: pointer;
    gap: 12px;
  }

  .glass-search__result[aria-selected='true'] {
    background: hsl(var(--fg) / 10%);
  }

  .glass-search__result-icon {
    display: grid;
    width: 28px;
    flex-shrink: 0;
    place-items: center;
  }

  .glass-search__result-icon :global(svg) {
    width: 20px;
    height: 20px;
  }

  .glass-search__result-text {
    display: flex;
    min-width: 0;
    flex: 1;
    flex-direction: column;
  }

  .glass-search__result-label {
    font-size: 15px;
    font-weight: 500;
    line-height: 1.25rem;
  }

  .glass-search__result-description {
    color: hsl(var(--muted));
    font-size: 0.75rem;
    line-height: 1rem;
  }

  .glass-search__result-layer {
    color: hsl(var(--muted));
    font-size: 13px;
  }

  .glass-search__empty {
    padding: 24px 0;
    margin: 0;
    color: hsl(var(--muted));
    font-size: 0.875rem;
    text-align: center;
  }

  /* The droplets, one per layer (four at most), at the field's end. */
  .glass-search__drops {
    position: absolute;
    top: 0;
    right: 0;
    width: 0;
    height: 48px;
  }

  .glass-search__drop {
    position: absolute;
    top: 0;
    display: grid;
    width: 48px;
    height: 48px;
    padding: 0;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: hsl(var(--fg));
    cursor: pointer;
    outline: none;
    place-items: center;
  }

  .glass-search__drop :global(svg) {
    width: 20px;
    height: 20px;
  }

  @media (prefers-reduced-motion: reduce) {
    .glass-search__row {
      transition: none;
    }
  }
</style>
