<script lang="ts" module>
  import type { LucideIcon } from '@lucide/svelte'

  /** One entry of a glass menu: an item, or a line between items. */
  export type GlassMenuItem =
    | {
        readonly label: string
        readonly icon?: LucideIcon
        /** Shown in the danger colour. */
        readonly danger?: boolean
        readonly disabled?: boolean
        readonly onselect?: () => void
      }
    | 'separator'
</script>

<script lang="ts">
  // A dropdown menu of liquid glass on a GlassStage: the menu grows over its button from the button's own glass.
  // The press throws the button down; the menu comes down from above and settles, and folds back into the button
  // when it closes. From the keys it opens and closes at once: arrows, Home, End, a letter, Enter or Space to choose,
  // Escape to close. Values from the liquid-glass kit (glass-popup.tsx, its MORPH).
  import { onMount, type Snippet } from 'svelte'
  import { useGlassStage } from './GlassStage.svelte'
  import { MorphPopup } from './shared/glass/popup'

  interface Props {
    /** The button's accessible name, when what it shows is not text. */
    triggerLabel?: string
    /** The menu's accessible name. */
    label: string
    items: readonly GlassMenuItem[]
    /** Told when it opens or closes. */
    onopenchange?: (open: boolean) => void
    /** What the glass button shows: its label (a GlassSwap comes back letter by letter) and an icon. */
    trigger?: Snippet
  }

  let { triggerLabel, label, items, onopenchange, trigger: triggerContent }: Props = $props()

  const stage = useGlassStage()
  let root = $state<HTMLDivElement | null>(null)
  let trigger = $state<HTMLButtonElement | null>(null)
  let wrap = $state<HTMLSpanElement | null>(null)
  let shadow = $state<HTMLSpanElement | null>(null)
  let panel = $state<HTMLDivElement | null>(null)
  let list = $state<HTMLDivElement | null>(null)
  const id = $props.id()

  onMount(() => {
    if (!root || !trigger || !wrap || !panel || !list) return
    const made = new MorphPopup(stage, { root, trigger, wrap, panel, list, shadow }, 1, 24)
    made.onOpenChange = (open) => onopenchange?.(open)
    const remove = stage.add(made)
    return () => {
      remove()
      made.dispose()
    }
  })

  function select(item: Exclude<GlassMenuItem, 'separator'>) {
    if (!item.disabled) item.onselect?.()
  }
</script>

<div bind:this={root} class="glass-dropdown" data-slot="glass-dropdown-menu" data-glass-skip="">
  <span bind:this={wrap} class="glass-dropdown__wrap">
    <button
      bind:this={trigger}
      type="button"
      class="glass-dropdown__trigger"
      aria-haspopup="menu"
      aria-expanded="false"
      aria-controls="{id}-menu"
      aria-label={triggerLabel}
    >
      {@render triggerContent?.()}
    </button>
  </span>
  <span bind:this={shadow} class="glass-dropdown__shadow" aria-hidden="true"></span>
  <div id="{id}-menu" bind:this={panel} class="glass-dropdown__panel" hidden>
    <div bind:this={list} class="glass-dropdown__list" role="menu" aria-label={label}>
      {#each items as item, index (index)}
        {#if item === 'separator'}
          <div class="glass-dropdown__separator" role="separator"></div>
        {:else}
          <!-- The menu's keys (Enter, Space) click the highlighted item: this click answers them too. -->
          <!-- svelte-ignore a11y_click_events_have_key_events -->
          <div
            class={['glass-dropdown__item', { 'glass-dropdown__item--danger': item.danger }]}
            role="menuitem"
            tabindex="-1"
            aria-disabled={item.disabled ? true : undefined}
            onclick={() => select(item)}
          >
            {#if item.icon}
              <item.icon aria-hidden="true" />
            {/if}
            {item.label}
          </div>
        {/if}
      {/each}
    </div>
  </div>
</div>

<style>
  .glass-dropdown {
    position: relative;
    z-index: 2;
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .glass-dropdown__wrap {
    display: block;
  }

  .glass-dropdown__trigger {
    display: inline-flex;
    height: 48px;
    align-items: center;
    justify-content: center;
    padding: 0 24px;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: hsl(var(--fg));
    cursor: pointer;
    font-size: 15px;
    font-weight: 500;
    gap: 8px;
    line-height: 1;
    outline: none;
    touch-action: none;
    transform-origin: center;
    white-space: nowrap;
  }

  .glass-dropdown__trigger:focus-visible {
    outline: 2px solid hsl(var(--accent) / 70%);
    outline-offset: 2px;
  }

  /* The button lets go of what it shows while the menu is out. */
  .glass-dropdown__trigger:global([data-away]) > :global(*) {
    opacity: 0;
  }

  .glass-dropdown__trigger :global(svg) {
    width: 16px;
    height: 16px;
    flex-shrink: 0;
  }

  :global([data-glass='css']) .glass-dropdown__trigger {
    background: hsl(var(--bg) / 60%);
    box-shadow: 0 0 0 1px hsl(var(--fg) / 10%);
  }

  :global([data-glass='wait']) .glass-dropdown__trigger {
    background: hsl(var(--bg) / 60%);
  }

  /* A box that follows the menu's glass and casts its shadow. */
  .glass-dropdown__shadow {
    position: absolute;
    top: 0;
    left: 0;
    box-shadow:
      0 20px 48px hsl(0 0% 0% / 10.5%),
      0 3px 10px hsl(0 0% 0% / 4.5%);
    opacity: 0;
    pointer-events: none;
  }

  .glass-dropdown__panel {
    position: absolute;
    z-index: 2;
    top: 50%;
    left: 50%;
    min-width: 176px;
    color: hsl(var(--fg));
    font-size: 15px;
    font-weight: 500;
    line-height: 1.25;
    translate: -50% -50%;
  }

  .glass-dropdown__panel[hidden] {
    display: none;
  }

  :global([data-glass='css']) .glass-dropdown__panel {
    border: 1px solid hsl(var(--line));
    border-radius: 24px;
    backdrop-filter: blur(16px);
    background: hsl(var(--bg) / 85%);
  }

  .glass-dropdown__list {
    display: flex;
    flex-direction: column;
    padding: 6px;
    transform-origin: center;
  }

  .glass-dropdown__separator {
    height: 1px;
    margin: 4px 14px;
    background: hsl(var(--fg) / 15%);
  }

  .glass-dropdown__item {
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

  .glass-dropdown__item:focus-visible {
    outline: 2px solid hsl(var(--accent) / 70%);
    outline-offset: 2px;
  }

  .glass-dropdown__item[aria-disabled='true'] {
    cursor: default;
    opacity: 0.4;
  }

  .glass-dropdown__item:global([data-highlighted]) {
    background: hsl(var(--fg) / 10%);
  }

  .glass-dropdown__item--danger {
    color: hsl(var(--danger));
  }

  .glass-dropdown__item :global(svg) {
    width: 16px;
    height: 16px;
    flex-shrink: 0;
  }
</style>
