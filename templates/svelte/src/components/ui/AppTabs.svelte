<script lang="ts" module>
  import type { LucideIcon } from '@lucide/svelte'

  export interface TabEntry {
    /** Also what the `panel` snippet is given, to draw that tab's panel. */
    value: string
    label: string
    icon?: LucideIcon
    disabled?: boolean
  }
</script>

<script lang="ts">
  // Tabs: a row of tabs and the panel of the one open. Arrow keys move between tabs; `panel(value)` draws a
  // tab's panel.
  import { Tabs } from 'bits-ui'
  import type { Snippet } from 'svelte'

  interface Props {
    value: string
    tabs: TabEntry[]
    label: string
    variant?: 'line' | 'pill'
    panel: Snippet<[string]>
    onchange?: (value: string) => void
  }

  let { value = $bindable(), tabs, label, variant = 'line', panel, onchange }: Props = $props()
</script>

<Tabs.Root
  {value}
  onValueChange={(next) => {
    value = next
    onchange?.(next)
  }}
  class="tabs"
>
  <Tabs.List class="tabs__list tabs__list--{variant}" aria-label={label}>
    {#each tabs as tab (tab.value)}
      <Tabs.Trigger class="tabs__trigger" value={tab.value} disabled={tab.disabled}>
        {#if tab.icon}
          <tab.icon size={15} aria-hidden="true" />
        {/if}
        {tab.label}
      </Tabs.Trigger>
    {/each}
  </Tabs.List>
  {#each tabs as tab (tab.value)}
    <Tabs.Content class="tabs__panel" value={tab.value}>
      {@render panel(tab.value)}
    </Tabs.Content>
  {/each}
</Tabs.Root>

<style>
  :global(.tabs) {
    display: flex;
    min-width: 0;
    flex-direction: column;
    gap: 12px;
  }

  :global(.tabs__list) {
    display: flex;
    overflow-x: auto;
  }

  :global(.tabs__trigger) {
    display: inline-flex;
    flex: 0 0 auto;
    align-items: center;
    border: 0;
    background: transparent;
    color: hsl(var(--muted));
    font-size: 0.88rem;
    font-weight: 500;
    gap: 7px;
    transition:
      background 0.15s ease-out,
      color 0.15s ease-out;
    white-space: nowrap;
  }

  :global(.tabs__trigger:hover:not(:disabled)),
  :global(.tabs__trigger[data-state='active']) {
    color: hsl(var(--fg));
  }

  /* Line: a rule under the list, and a mark under the tab open. */
  :global(.tabs__list--line) {
    border-bottom: 1px solid hsl(var(--line));
    gap: 4px;
  }

  :global(.tabs__list--line .tabs__trigger) {
    position: relative;
    padding: 8px 12px;
    border-radius: var(--radius-sm) var(--radius-sm) 0 0;
  }

  :global(.tabs__list--line .tabs__trigger[data-state='active']::after) {
    position: absolute;
    right: 8px;
    bottom: -1px;
    left: 8px;
    height: 2px;
    border-radius: 2px 2px 0 0;
    background: hsl(var(--accent));
    content: '';
  }

  /* Pill: the list is a tray, the tab open is raised in it. */
  :global(.tabs__list--pill) {
    width: fit-content;
    max-width: 100%;
    padding: 3px;
    border-radius: 9px;
    background: hsl(var(--bg-deep));
    gap: 2px;
  }

  :global(.tabs__list--pill .tabs__trigger) {
    padding: 6px 12px;
    border-radius: 7px;
  }

  :global(.tabs__list--pill .tabs__trigger[data-state='active']) {
    background: hsl(var(--panel));
  }

  :global(.tabs__panel) {
    border-radius: var(--radius-sm);
    font-size: 0.88rem;
  }

  :global(.tabs__panel:focus-visible) {
    outline: 2px solid hsl(var(--accent) / 70%);
    outline-offset: 2px;
  }
</style>
