<script lang="ts">
  // Buttons to move through the pages of a long list: previous, the first and last pages, the pages around the
  // current one, next. Arrow keys, Home and End move between the buttons.
  import { ChevronLeft, ChevronRight, Ellipsis } from '@lucide/svelte'
  import { Pagination } from 'bits-ui'
  import { t } from '@/i18n/index.svelte'

  interface Props {
    /** The page on screen, counted from 1. */
    page: number
    /** How many entries there are in all. */
    total: number
    pageSize?: number
    /** How many pages show on each side of the current one. */
    siblingCount?: number
    label?: string
    onchange?: (page: number) => void
  }

  let {
    page = $bindable(),
    total,
    pageSize = 10,
    siblingCount = 1,
    label,
    onchange,
  }: Props = $props()

  type Slot = { type: 'page'; value: number; key: string } | { type: 'ellipsis'; key: string }

  function span(start: number, end: number): number[] {
    return Array.from({ length: end - start + 1 }, (_, index) => start + index)
  }

  // The first and last pages, the current one and its siblings, an ellipsis for the pages left out: always the
  // same number of slots, so that the buttons do not shift while paging (Reka UI's rule, with its edges shown).
  const slots = $derived.by((): Slot[] => {
    const last = Math.max(1, Math.ceil(total / pageSize))
    const left = Math.max(page - siblingCount, 1)
    const right = Math.min(page + siblingCount, last)
    const itemCount = Math.min(2 * siblingCount + 5, last) - 2
    const leftGap = left > 3 && Math.abs(last - itemCount) > 2 && Math.abs(left - 1) > 2
    const rightGap =
      right < last - 2 && Math.abs(last - itemCount) > 2 && Math.abs(last - right) > 2
    let numbers: (number | null)[] = span(1, last)
    if (!leftGap && rightGap) numbers = [...span(1, itemCount), null, last]
    else if (leftGap && !rightGap) numbers = [1, null, ...span(last - itemCount + 1, last)]
    else if (leftGap && rightGap) numbers = [1, null, ...span(left, right), null, last]
    return numbers.map((value, index): Slot =>
      value === null
        ? { type: 'ellipsis', key: `ellipsis-${index}` }
        : { type: 'page', value, key: `page-${value}` },
    )
  })
</script>

<Pagination.Root
  count={total}
  perPage={pageSize}
  {siblingCount}
  {page}
  onPageChange={(next) => {
    page = next
    onchange?.(next)
  }}
  aria-label={label ?? t('controls.pagination.label')}
>
  {#snippet child({ props })}
    <nav {...props} class="pagination">
      <div class="pagination__list">
        <Pagination.PrevButton
          class="pagination__button"
          aria-label={t('controls.pagination.previous')}
        >
          <ChevronLeft size={15} />
        </Pagination.PrevButton>
        {#each slots as item (item.key)}
          {#if item.type === 'page'}
            <Pagination.Page class="pagination__button" page={item}>
              {item.value}
            </Pagination.Page>
          {:else}
            <span class="pagination__ellipsis">
              <Ellipsis size={15} />
            </span>
          {/if}
        {/each}
        <Pagination.NextButton
          class="pagination__button"
          aria-label={t('controls.pagination.next')}
        >
          <ChevronRight size={15} />
        </Pagination.NextButton>
      </div>
    </nav>
  {/snippet}
</Pagination.Root>

<style>
  .pagination__list {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
  }

  /* The buttons are drawn by Bits UI components: global, under the list. */
  .pagination__list :global(.pagination__button),
  .pagination__ellipsis {
    display: inline-flex;
    min-width: 32px;
    height: 32px;
    align-items: center;
    justify-content: center;
    padding: 0 8px;
    border-radius: var(--radius);
    font-size: 0.86rem;
    font-variant-numeric: tabular-nums;
  }

  .pagination__list :global(.pagination__button) {
    border: 1px solid transparent;
    background: transparent;
    color: hsl(var(--fg));
    transition:
      background 0.15s ease-out,
      border-color 0.15s ease-out;
  }

  .pagination__list :global(.pagination__button:hover:not(:disabled)) {
    background: hsl(var(--fg) / 8%);
  }

  .pagination__list :global(.pagination__button[data-selected]) {
    border-color: hsl(var(--accent));
    background: hsl(var(--accent));
    color: hsl(var(--accent-fg));
  }

  .pagination__ellipsis {
    color: hsl(var(--muted));
  }
</style>
