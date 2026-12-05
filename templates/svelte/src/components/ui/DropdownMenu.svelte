<script lang="ts" module>
  import type { LucideIcon } from '@lucide/svelte'

  export interface MenuItem {
    id: string
    label: string
    icon?: LucideIcon
    danger?: boolean
    /** Draws a separator above the item. */
    separated?: boolean
    disabled?: boolean
  }
</script>

<script lang="ts">
  // A menu of actions opened by its trigger (a click, Enter, Space or the down arrow). Arrow keys move, Enter
  // picks, Escape closes; `onselect` hears the id of the action picked. The caller writes the trigger with the
  // props it is handed: `{#snippet trigger(props)}<button {...props}>…</button>{/snippet}`.
  import { DropdownMenu } from 'bits-ui'
  import type { Snippet } from 'svelte'
  import './shared/popup.css'

  interface Props {
    items: MenuItem[]
    align?: 'start' | 'center' | 'end'
    /** The element that opens the menu, drawn with the props it is handed. */
    trigger: Snippet<[Record<string, unknown>]>
    onselect?: (id: string) => void
  }

  let { items, align = 'end', trigger, onselect }: Props = $props()
</script>

<DropdownMenu.Root>
  <DropdownMenu.Trigger>
    {#snippet child({ props })}
      {@render trigger(props)}
    {/snippet}
  </DropdownMenu.Trigger>
  <DropdownMenu.Portal>
    <DropdownMenu.Content class="popup popup--menu" {align} sideOffset={6}>
      {#each items as item (item.id)}
        {#if item.separated}
          <DropdownMenu.Separator class="popup__separator" />
        {/if}
        <DropdownMenu.Item
          class={['popup__item', item.danger && 'popup__item--danger']}
          disabled={item.disabled}
          onSelect={() => onselect?.(item.id)}
        >
          {#if item.icon}
            <item.icon size={15} />
          {/if}
          {item.label}
        </DropdownMenu.Item>
      {/each}
    </DropdownMenu.Content>
  </DropdownMenu.Portal>
</DropdownMenu.Root>
