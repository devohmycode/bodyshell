<script lang="ts" module>
  export interface MenuOption {
    value: string
    label: string
  }
</script>

<script lang="ts">
  // A dropdown list of choices, in one list or in groups set apart by a line. Arrow keys move, Enter picks,
  // typing jumps to a choice; `onpreview` hears the choice under the pointer or the keys (a blend mode tried
  // before it is picked), and `onclose` hears the list close.
  import { ChevronDown } from '@lucide/svelte'
  import { Select } from 'bits-ui'

  interface Props {
    value: string
    options?: MenuOption[]
    groups?: MenuOption[][]
    label: string
    onchange?: (value: string) => void
    onpreview?: (value: string) => void
    onclose?: () => void
  }

  let {
    value = $bindable(),
    options,
    groups,
    label,
    onchange,
    onpreview,
    onclose,
  }: Props = $props()

  const lists = $derived(groups ?? [options ?? []])
  const items = $derived(lists.flat())
  const current = $derived(items.find((option) => option.value === value)?.label ?? value)

  function pick(next: string | undefined) {
    if (next === undefined || next === value) return
    value = next
    onchange?.(next)
  }
</script>

<Select.Root
  type="single"
  {value}
  {items}
  onValueChange={pick}
  onOpenChange={(open) => {
    if (!open) onclose?.()
  }}
>
  <Select.Trigger class="menu-button menu__trigger" aria-label={label}>
    <span class="menu__value">{current}</span>
    <ChevronDown size={15} />
  </Select.Trigger>
  <Select.Portal>
    <Select.Content class="menu__panel" sideOffset={6} align="end">
      <Select.Viewport>
        {#each lists as list, index (index)}
          <Select.Group class="menu__group">
            {#each list as option (option.value)}
              <Select.Item
                class="menu__item"
                value={option.value}
                label={option.label}
                onHighlight={() => onpreview?.(option.value)}
              >
                {option.label}
              </Select.Item>
            {/each}
          </Select.Group>
        {/each}
      </Select.Viewport>
    </Select.Content>
  </Select.Portal>
</Select.Root>

<style>
  :global(.menu__trigger) {
    justify-content: space-between;
    width: 210px;
  }

  .menu__value {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* Global: the list is drawn in a portal, outside this component. */
  :global(.menu__panel) {
    z-index: 80;
    width: max(var(--bits-select-anchor-width), 180px);
    max-height: min(320px, var(--bits-select-content-available-height));
    padding: 6px;
    border: 1px solid hsl(var(--line));
    border-radius: 10px;
    background: hsl(var(--panel));
    box-shadow: var(--shadow);
    color: hsl(var(--fg));
    overflow: auto;
  }

  :global(.menu__group + .menu__group) {
    margin-top: 6px;
    padding-top: 6px;
    border-top: 1px solid hsl(var(--line));
  }

  :global(.menu__item) {
    padding: 7px 10px;
    border-radius: 6px;
    cursor: pointer;
    font-size: 0.9rem;
    outline: none;
    user-select: none;
  }

  :global(.menu__item[data-highlighted]),
  :global(.menu__item[data-selected]) {
    background: hsl(var(--accent) / 18%);
  }
</style>
