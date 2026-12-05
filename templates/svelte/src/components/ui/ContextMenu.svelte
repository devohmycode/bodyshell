<script lang="ts">
  // A menu of actions that opens on a right click, a long press or the Menu key over an area. Arrow keys move,
  // Enter picks, Escape closes; `onselect` hears the id of the action picked. The caller writes the area with
  // the props it is handed: `{#snippet trigger(props)}<div {...props}>…</div>{/snippet}`.
  import { ContextMenu } from 'bits-ui'
  import type { Snippet } from 'svelte'
  import type { MenuItem } from '@/components/ui/DropdownMenu.svelte'
  import './shared/popup.css'

  interface Props {
    items: MenuItem[]
    /** The area that answers a right click or a long press, drawn with the props it is handed. */
    trigger: Snippet<[Record<string, unknown>]>
    onselect?: (id: string) => void
  }

  let { items, trigger, onselect }: Props = $props()
</script>

<ContextMenu.Root>
  <ContextMenu.Trigger>
    {#snippet child({ props })}
      {@render trigger(props)}
    {/snippet}
  </ContextMenu.Trigger>
  <ContextMenu.Portal>
    <ContextMenu.Content class="popup popup--menu">
      {#each items as item (item.id)}
        {#if item.separated}
          <ContextMenu.Separator class="popup__separator" />
        {/if}
        <ContextMenu.Item
          class={['popup__item', item.danger && 'popup__item--danger']}
          disabled={item.disabled}
          onSelect={() => onselect?.(item.id)}
        >
          {#if item.icon}
            <item.icon size={15} />
          {/if}
          {item.label}
        </ContextMenu.Item>
      {/each}
    </ContextMenu.Content>
  </ContextMenu.Portal>
</ContextMenu.Root>
