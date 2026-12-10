<script lang="ts" module>
  /** One tile of a GlassAccordionTiles: its question; the `panel` snippet draws its answer. */
  export interface GlassAccordionTile {
    readonly value: string
    readonly title: string
  }
</script>

<script lang="ts">
  // An accordion of liquid glass tiles on a GlassStage: a block of tiles that part. One spring per tile
  // (stiffness 300, damping 20) drives its panel's height, its margins and its corners: an open tile stands
  // 10 px clear of its neighbours, rounded all round, and the neighbours round the corners facing it. Up to
  // eight tiles. `panel(value)` draws the answer of each tile. Values from the liquid-glass kit
  // (glass-accordion.tsx, its tiles).
  import { ChevronDown } from '@lucide/svelte'
  import { onMount, type Snippet, untrack } from 'svelte'
  import { useGlassStage } from './GlassStage.svelte'
  import { TilesPart } from './shared/glass/parts/accordion-tiles'

  interface Props {
    items: readonly GlassAccordionTile[]
    /** The open tile, or null; bind it to hold it in the page, or leave it out and the tiles hold it. */
    value?: string | null
    /** The tile open at first. */
    defaultValue?: string
    /** Draws the answer of the tile whose value it is given. */
    panel: Snippet<[string]>
    onchange?: (value: string | null) => void
  }

  let { items, value = $bindable(), defaultValue, panel, onchange }: Props = $props()

  const stage = useGlassStage()
  let root = $state<HTMLDivElement | null>(null)
  const id = $props.id()
  // A plain object, never a reactive one: the stage moves it every frame.
  let part: TilesPart | null = null

  /** Whether a tile is open as the page renders it; the part opens and closes them after. */
  const opened = (item: GlassAccordionTile) => item.value === (value ?? defaultValue)

  onMount(() => {
    if (root === null) return
    const made = new TilesPart(stage, root)
    made.onChange = (index) => {
      const next = items[index]?.value ?? null
      value = next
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

  // The tiles are read once; the open one follows `value`.
  $effect(() => {
    const [now, list] = [value, items]
    untrack(() => {
      if (now === undefined) return
      const index = list.findIndex((item) => item.value === now)
      if (part && part.current() !== index) part.select(index)
    })
  })
</script>

<div bind:this={root} class="glass-tiles" data-slot="glass-accordion-tiles" data-glass-skip="">
  {#each items as item, index (item.value)}
    <div class="glass-tiles__tile" data-glass-tile="" data-open={opened(item) ? '' : undefined}>
      <h3 class="glass-tiles__heading">
        <button
          id="{id}-q{index}"
          type="button"
          class="glass-tiles__question"
          aria-expanded={opened(item)}
          aria-controls="{id}-p{index}"
        >
          {item.title}
          <ChevronDown aria-hidden="true" />
        </button>
      </h3>
      <div
        id="{id}-p{index}"
        class="glass-tiles__panel"
        role="region"
        aria-labelledby="{id}-q{index}"
        inert={!opened(item)}
      >
        <div class="glass-tiles__answer">
          {@render panel(item.value)}
        </div>
      </div>
    </div>
  {/each}
</div>

<style>
  .glass-tiles {
    position: relative;
    z-index: 2;
    display: flex;
    width: min(448px, 100% - 32px);
    flex-direction: column;
  }

  .glass-tiles__tile {
    position: relative;
    padding: 0 24px;
    border: 1px solid transparent;
    color: hsl(var(--fg));
  }

  :global([data-glass='css']) .glass-tiles__tile,
  :global([data-glass='wait']) .glass-tiles__tile {
    background: hsl(var(--bg) / 60%);
  }

  /* A line between two tiles that touch. */
  .glass-tiles__tile:global([data-seam])::before {
    position: absolute;
    top: 0;
    right: 18px;
    left: 18px;
    height: 1px;
    background: hsl(var(--fg) / 10%);
    content: '';
  }

  .glass-tiles__heading {
    margin: 0;
  }

  .glass-tiles__question {
    display: flex;
    width: 100%;
    justify-content: space-between;
    padding: 10px 0;
    border: 0;
    background: transparent;
    color: inherit;
    cursor: pointer;
    font: inherit;
    font-size: 1rem;
    font-weight: 600;
    gap: 16px;
    line-height: 1.35;
    outline: none;
    text-align: left;
  }

  .glass-tiles__question:hover {
    text-decoration: underline;
  }

  .glass-tiles__question:focus-visible {
    outline: 2px solid hsl(var(--accent) / 70%);
    outline-offset: 2px;
  }

  .glass-tiles__question :global(svg) {
    width: 16px;
    height: 16px;
    flex-shrink: 0;
    margin-top: 4px;
    color: hsl(var(--muted));
    transition: rotate 200ms cubic-bezier(0.4, 0, 0.2, 1);
  }

  .glass-tiles__tile[data-open] .glass-tiles__question :global(svg) {
    rotate: 180deg;
  }

  .glass-tiles__panel {
    overflow: hidden;
    height: 0;
  }

  .glass-tiles__answer {
    padding-bottom: 10px;
    color: hsl(var(--muted));
    font-size: 1rem;
    line-height: 26px;
  }

  @media (prefers-reduced-motion: reduce) {
    .glass-tiles__question :global(svg) {
      transition: none;
    }
  }
</style>
