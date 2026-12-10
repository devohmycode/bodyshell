<script lang="ts" module>
  export interface Crumb {
    label: string
    /** The address of its page, as the app's router writes it (`href('home')`); without one, a click only calls `onselect`. */
    href?: string
  }
</script>

<script lang="ts">
  // The path from the root to the page on screen, as links. With `max`, the levels in the middle fold into a
  // menu that opens on a click or Enter; arrow keys move through it.
  import { ChevronRight, Ellipsis } from '@lucide/svelte'
  import { DropdownMenu } from 'bits-ui'
  import { t } from '@/i18n/index.svelte'
  import './shared/popup.css'

  interface Props {
    /** From the root to the page on screen, which is the last one. */
    items: Crumb[]
    label?: string
    /** How many items stay in view; the ones in the middle fold into a menu. */
    max?: number
    /** Hears the level chosen, by its index in `items`. */
    onselect?: (index: number) => void
  }

  let { items, label, max, onselect }: Props = $props()

  interface Entry {
    index: number
    crumb: Crumb
  }

  type Part = ({ kind: 'item' } & Entry) | { kind: 'fold'; entries: Entry[] }

  const parts = $derived.by((): Part[] => {
    const entries = items.map((crumb, index): Entry => ({ index, crumb }))
    const item = (entry: Entry): Part => ({ kind: 'item', ...entry })
    if (max === undefined || max < 2 || entries.length <= max) return entries.map(item)
    // The root stays, then the fold, then the last levels up to `max` in all.
    const tailStart = entries.length - (max - 1)
    return [
      ...entries.slice(0, 1).map(item),
      { kind: 'fold', entries: entries.slice(1, tailStart) },
      ...entries.slice(tailStart).map(item),
    ]
  })
</script>

<nav class="crumbs" aria-label={label ?? t('controls.breadcrumb.label')}>
  <ol class="crumbs__list">
    {#each parts as part, position (part.kind === 'fold' ? 'fold' : part.index)}
      {#if position > 0}
        <li class="crumbs__separator" aria-hidden="true">
          <ChevronRight size={14} />
        </li>
      {/if}
      {#if part.kind === 'fold'}
        <li class="crumbs__item">
          <DropdownMenu.Root>
            <DropdownMenu.Trigger>
              {#snippet child({ props })}
                <button
                  {...props}
                  class="crumbs__link crumbs__fold"
                  type="button"
                  aria-label={t('controls.breadcrumb.showHidden')}
                >
                  <Ellipsis size={15} />
                </button>
              {/snippet}
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content class="popup popup--menu" align="start" sideOffset={6}>
                {#each part.entries as entry (entry.index)}
                  <!-- A folded level with a page is a link in the menu: the app's router opens it, on a click or Enter. -->
                  <DropdownMenu.Item class="popup__item" onSelect={() => onselect?.(entry.index)}>
                    {#snippet child({ props })}
                      {#if entry.crumb.href !== undefined}
                        <a {...props} href={entry.crumb.href}>{entry.crumb.label}</a>
                      {:else}
                        <div {...props}>{entry.crumb.label}</div>
                      {/if}
                    {/snippet}
                  </DropdownMenu.Item>
                {/each}
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </li>
      {:else}
        <li class="crumbs__item">
          {#if part.index === items.length - 1}
            <span class="crumbs__current" aria-current="page">{part.crumb.label}</span>
          {:else if part.crumb.href !== undefined}
            <a class="crumbs__link" href={part.crumb.href} onclick={() => onselect?.(part.index)}>
              {part.crumb.label}
            </a>
          {:else}
            <button class="crumbs__link" type="button" onclick={() => onselect?.(part.index)}>
              {part.crumb.label}
            </button>
          {/if}
        </li>
      {/if}
    {/each}
  </ol>
</nav>

<style>
  .crumbs__list {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    padding: 0;
    margin: 0;
    font-size: 0.88rem;
    gap: 4px;
    list-style: none;
  }

  .crumbs__item {
    display: inline-flex;
    min-width: 0;
    align-items: center;
  }

  .crumbs__separator {
    display: inline-flex;
    color: hsl(var(--muted) / 70%);
  }

  .crumbs__link {
    padding: 3px 6px;
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    color: hsl(var(--muted));
    text-decoration: none;
    transition:
      background 0.15s ease-out,
      color 0.15s ease-out;
  }

  .crumbs__link:hover {
    background: hsl(var(--fg) / 8%);
    color: hsl(var(--fg));
  }

  .crumbs__fold {
    display: inline-flex;
    align-items: center;
  }

  .crumbs__current {
    padding: 3px 6px;
    color: hsl(var(--fg));
    font-weight: 500;
  }
</style>
