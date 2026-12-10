<script lang="ts" module>
  export interface AccordionEntry {
    /** Also what the `panel` snippet is given, to draw that entry's content. */
    value: string
    title: string
    disabled?: boolean
  }
</script>

<script lang="ts">
  // A list of titles that each open their content below them, one at a time or several with `multiple`; a
  // second click closes. Arrow keys, Home and End move between titles; `panel(value)` draws an entry's content.
  import { ChevronDown } from '@lucide/svelte'
  import { Accordion } from 'bits-ui'
  import type { Snippet } from 'svelte'

  interface Props {
    /** The entry open (`''` for none), or the entries open when `multiple` is set. */
    value?: string | string[]
    items: AccordionEntry[]
    /** Lets several entries stay open at once. */
    multiple?: boolean
    panel: Snippet<[string]>
    onchange?: (value: string | string[]) => void
  }

  let { value = $bindable(), items, multiple = false, panel, onchange }: Props = $props()

  // Bits UI takes a string for one entry and a list for several: the value is read in the form wanted.
  const one = $derived(Array.isArray(value) ? (value[0] ?? '') : (value ?? ''))
  const several = $derived(Array.isArray(value) ? value : value ? [value] : [])

  function change(next: string | string[]) {
    value = next
    onchange?.(next)
  }
</script>

{#snippet entries()}
  {#each items as item (item.value)}
    <Accordion.Item class="accordion__item" value={item.value} disabled={item.disabled}>
      <Accordion.Header class="accordion__header">
        <Accordion.Trigger class="accordion__trigger">
          {item.title}
          <ChevronDown class="accordion__chevron" size={16} aria-hidden="true" />
        </Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Content class="accordion__content">
        <div class="accordion__body">
          {@render panel(item.value)}
        </div>
      </Accordion.Content>
    </Accordion.Item>
  {/each}
{/snippet}

{#if multiple}
  <Accordion.Root class="accordion" type="multiple" value={several} onValueChange={change}>
    {@render entries()}
  </Accordion.Root>
{:else}
  <Accordion.Root class="accordion" type="single" value={one} onValueChange={change}>
    {@render entries()}
  </Accordion.Root>
{/if}

<style>
  /* Global: the parts are drawn by Bits UI components, outside this component's scope. */
  :global(.accordion__item + .accordion__item) {
    border-top: 1px solid hsl(var(--line));
  }

  :global(.accordion__header) {
    display: flex;
    margin: 0;
  }

  :global(.accordion__trigger) {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: space-between;
    padding: 12px 2px;
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    color: hsl(var(--fg));
    font-size: 0.92rem;
    font-weight: 500;
    gap: 12px;
    text-align: start;
  }

  :global(.accordion__chevron) {
    flex: 0 0 auto;
    color: hsl(var(--icon));
    transition: transform 0.2s ease-out;
  }

  :global(.accordion__trigger[data-state='open'] .accordion__chevron) {
    transform: rotate(180deg);
  }

  :global(.accordion__content) {
    overflow: hidden;
  }

  :global(.accordion__content[data-state='open']) {
    animation: accordion-open 0.2s ease-out;
  }

  :global(.accordion__content[data-state='closed']) {
    animation: accordion-close 0.2s ease-out;
  }

  .accordion__body {
    padding: 0 2px 14px;
    color: hsl(var(--muted));
    font-size: 0.88rem;
    line-height: 1.55;
  }

  @keyframes accordion-open {
    from {
      height: 0;
    }

    to {
      height: var(--bits-accordion-content-height);
    }
  }

  @keyframes accordion-close {
    from {
      height: var(--bits-accordion-content-height);
    }

    to {
      height: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    :global(.accordion__content),
    :global(.accordion__chevron) {
      animation: none !important;
      transition: none;
    }
  }
</style>
