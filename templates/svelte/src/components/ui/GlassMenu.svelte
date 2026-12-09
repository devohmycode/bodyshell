<script lang="ts" module>
  import type { LucideIcon } from '@lucide/svelte'

  /** One entry of a GlassMenu: an item (one may hold a submenu's items), or a line between items. */
  export type GlassMenuEntry =
    | {
        readonly label: string
        readonly icon?: LucideIcon
        /** Shown in the danger colour. */
        readonly danger?: boolean
        readonly disabled?: boolean
        readonly onselect?: () => void
        /** The submenu's items: they open beside this entry. */
        readonly items?: readonly GlassMenuEntry[]
      }
    | 'separator'
</script>

<script lang="ts">
  // A menu of liquid glass on a GlassStage: the button's own glass pours down into the menu, the side facing it
  // first, and runs back when it closes. One entry may hold a submenu: a card of the same glass beside its row,
  // opened by pointing at it, Enter, Space or the right arrow (the left arrow and Escape close it). From the keys
  // the menu opens and closes at once. Values from the liquid-glass kit (glass-menu.tsx and glass-popup.tsx).
  import { ChevronRight } from '@lucide/svelte'
  import { onMount, type Snippet } from 'svelte'
  import { useGlassStage } from './GlassStage.svelte'
  import { MenuPart } from './shared/glass/parts/menu'

  interface Props {
    /** The button's and the menu's accessible name. */
    label: string
    items: readonly GlassMenuEntry[]
    /** Told when it opens or closes. */
    onopenchange?: (open: boolean) => void
    /** What the round glass button shows: an icon. */
    icon?: Snippet
  }

  let { label, items, onopenchange, icon }: Props = $props()

  const stage = useGlassStage()
  let root = $state<HTMLDivElement | null>(null)
  let trigger = $state<HTMLButtonElement | null>(null)
  let wrap = $state<HTMLSpanElement | null>(null)
  let shadow = $state<HTMLSpanElement | null>(null)
  let panel = $state<HTMLDivElement | null>(null)
  let list = $state<HTMLDivElement | null>(null)
  let sub = $state<HTMLDivElement | null>(null)
  const id = $props.id()
  const subItems = $derived.by(() => {
    const parent = items.find((entry) => entry !== 'separator' && entry.items !== undefined)
    return parent !== undefined && parent !== 'separator' ? parent.items : undefined
  })

  onMount(() => {
    if (!root || !trigger || !wrap || !panel || !list) return
    const made = new MenuPart(stage, { root, trigger, wrap, panel, list, shadow }, sub)
    made.onOpenChange = (open) => onopenchange?.(open)
    const remove = stage.add(made)
    return () => {
      remove()
      made.dispose()
    }
  })

  function select(entry: Exclude<GlassMenuEntry, 'separator'>) {
    if (!entry.disabled && entry.items === undefined) entry.onselect?.()
  }
</script>

<div bind:this={root} class="glass-menu" data-slot="glass-menu" data-glass-skip="">
  <span bind:this={wrap} class="glass-menu__wrap">
    <button
      bind:this={trigger}
      type="button"
      class="glass-menu__trigger"
      aria-label={label}
      aria-haspopup="menu"
      aria-expanded="false"
      aria-controls="{id}-menu"
    >
      <span class="glass-menu__icon" data-glass-label="">
        {@render icon?.()}
      </span>
    </button>
  </span>
  <span bind:this={shadow} class="glass-menu__shadow" aria-hidden="true"></span>
  <div id="{id}-menu" bind:this={panel} class="glass-menu__panel" hidden>
    <div bind:this={list} class="glass-menu__list" role="menu" aria-label={label}>
      {#each items as entry, index (index)}
        {#if entry === 'separator'}
          <div class="glass-menu__separator" role="separator"></div>
        {:else}
          <!-- The menu's keys (Enter, Space) click the highlighted item: this click answers them too. -->
          <!-- svelte-ignore a11y_click_events_have_key_events -->
          <div
            id={entry.items === undefined ? undefined : `${id}-parent`}
            class={['glass-menu__item', { 'glass-menu__item--danger': entry.danger }]}
            role="menuitem"
            tabindex="-1"
            aria-disabled={entry.disabled ? true : undefined}
            aria-haspopup={entry.items === undefined ? undefined : 'menu'}
            aria-expanded={entry.items === undefined ? undefined : false}
            onclick={() => select(entry)}
          >
            {#if entry.icon}
              <entry.icon aria-hidden="true" />
            {/if}
            {entry.label}
            {#if entry.items !== undefined}
              <ChevronRight class="glass-menu__more" aria-hidden="true" />
            {/if}
          </div>
        {/if}
      {/each}
    </div>
    {#if subItems !== undefined}
      <div bind:this={sub} class="glass-menu__sub" role="menu" aria-labelledby="{id}-parent" hidden>
        <div class="glass-menu__list">
          {#each subItems as entry, index (index)}
            {#if entry === 'separator'}
              <div class="glass-menu__separator" role="separator"></div>
            {:else}
              <!-- The menu's keys (Enter, Space) click the highlighted item: this click answers them too. -->
              <!-- svelte-ignore a11y_click_events_have_key_events -->
              <div
                class={['glass-menu__item', { 'glass-menu__item--danger': entry.danger }]}
                role="menuitem"
                tabindex="-1"
                aria-disabled={entry.disabled ? true : undefined}
                onclick={() => select(entry)}
              >
                {#if entry.icon}
                  <entry.icon aria-hidden="true" />
                {/if}
                {entry.label}
              </div>
            {/if}
          {/each}
        </div>
      </div>
    {/if}
  </div>
</div>

<style>
  .glass-menu {
    position: relative;
    z-index: 2;
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .glass-menu__wrap {
    display: block;
  }

  .glass-menu__trigger {
    display: inline-flex;
    width: 48px;
    height: 48px;
    align-items: center;
    justify-content: center;
    padding: 0;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: hsl(var(--fg));
    cursor: pointer;
    outline: none;
    touch-action: none;
    transform-origin: center;
  }

  .glass-menu__trigger:focus-visible {
    outline: 2px solid hsl(var(--accent) / 70%);
    outline-offset: 2px;
  }

  .glass-menu__trigger :global(svg) {
    width: 16px;
    height: 16px;
    flex-shrink: 0;
  }

  :global([data-glass='css']) .glass-menu__trigger {
    background: hsl(var(--bg) / 60%);
    box-shadow: 0 0 0 1px hsl(var(--fg) / 10%);
  }

  :global([data-glass='wait']) .glass-menu__trigger {
    background: hsl(var(--bg) / 60%);
  }

  .glass-menu__icon {
    display: inline-flex;
    align-items: center;
  }

  /* A box that follows the menu's glass and casts its shadow. */
  .glass-menu__shadow {
    position: absolute;
    top: 0;
    left: 0;
    box-shadow:
      0 20px 48px hsl(0 0% 0% / 10.5%),
      0 3px 10px hsl(0 0% 0% / 4.5%);
    opacity: 0;
    pointer-events: none;
  }

  .glass-menu__panel {
    position: absolute;
    z-index: 2;
    top: calc(100% + 8px);
    left: 50%;
    min-width: 176px;
    color: hsl(var(--fg));
    font-size: 15px;
    font-weight: 500;
    line-height: 1.25;
    translate: -50% 0;
  }

  .glass-menu__sub {
    position: absolute;
    top: 0;
    left: calc(100% + 8px);
    min-width: 176px;
    transform-origin: left top;
  }

  .glass-menu__panel[hidden],
  .glass-menu__sub[hidden] {
    display: none;
  }

  :global([data-glass='css']) .glass-menu__panel,
  :global([data-glass='css']) .glass-menu__sub {
    border: 1px solid hsl(var(--line));
    border-radius: 24px;
    backdrop-filter: blur(16px);
    background: hsl(var(--bg) / 85%);
  }

  .glass-menu__list {
    display: flex;
    flex-direction: column;
    padding: 6px;
    transform-origin: center;
  }

  .glass-menu__separator {
    height: 1px;
    margin: 4px 14px;
    background: hsl(var(--fg) / 15%);
  }

  .glass-menu__item {
    display: flex;
    height: 40px;
    align-items: center;
    padding: 0 14px;
    border-radius: 16px;
    cursor: pointer;
    gap: 10px;
    outline: none;
    white-space: nowrap;
  }

  .glass-menu__item:focus-visible {
    outline: 2px solid hsl(var(--accent) / 70%);
    outline-offset: 2px;
  }

  .glass-menu__item[aria-disabled='true'] {
    cursor: default;
    opacity: 0.4;
  }

  .glass-menu__item:global([data-highlighted]) {
    background: hsl(var(--fg) / 10%);
  }

  .glass-menu__item--danger {
    color: hsl(var(--danger));
  }

  .glass-menu__item :global(svg) {
    width: 16px;
    height: 16px;
    flex-shrink: 0;
  }

  .glass-menu__item :global(.glass-menu__more) {
    margin-left: auto;
    color: hsl(var(--muted));
  }
</style>
