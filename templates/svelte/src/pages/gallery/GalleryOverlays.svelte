<script lang="ts">
  // The Overlays family of the Components page: dialogs, a side sheet, menus, popovers, a hover card, a tooltip,
  // a toast and the command palette (Ctrl+K), with demo content.
  import {
    Copy,
    Ellipsis,
    House,
    LayoutGrid,
    Monitor,
    Moon,
    Pencil,
    Settings,
    Sun,
    Trash2,
  } from '@lucide/svelte'
  import AppAvatar from '@/components/ui/AppAvatar.svelte'
  import AppButton from '@/components/ui/AppButton.svelte'
  import AppDialog from '@/components/ui/AppDialog.svelte'
  import AppPopover from '@/components/ui/AppPopover.svelte'
  import AppSheet from '@/components/ui/AppSheet.svelte'
  import AppTooltip from '@/components/ui/AppTooltip.svelte'
  import CommandPalette, { type CommandGroup } from '@/components/ui/CommandPalette.svelte'
  import ConfirmDialog from '@/components/ui/ConfirmDialog.svelte'
  import ContextMenu from '@/components/ui/ContextMenu.svelte'
  import DropdownMenu, { type MenuItem } from '@/components/ui/DropdownMenu.svelte'
  import HoverCard from '@/components/ui/HoverCard.svelte'
  import KbdKey from '@/components/ui/KbdKey.svelte'
  import SwitchControl from '@/components/ui/SwitchControl.svelte'
  import TextField from '@/components/ui/TextField.svelte'
  import { notify } from '@/lib/toasts.svelte'
  import { navigate, type RouteName } from '@/router.svelte'
  import { appearance } from '@/stores/appearance.svelte'
  import GallerySection from './GallerySection.svelte'

  let name = $state('Untitled project')
  let width = $state('1280')
  let height = $state('720')
  let dialogOpen = $state(false)
  let confirmOpen = $state(false)
  let sheetOpen = $state(false)
  let paletteOpen = $state(false)
  let alerts = $state(true)
  let sounds = $state(false)

  const menuItems: MenuItem[] = [
    { id: 'rename', label: 'Rename', icon: Pencil },
    { id: 'duplicate', label: 'Duplicate', icon: Copy },
    { id: 'delete', label: 'Delete', icon: Trash2, danger: true, separated: true },
  ]

  const commands: CommandGroup[] = [
    {
      label: 'Go to',
      items: [
        { id: 'go:home', label: 'Home', icon: House },
        { id: 'go:components', label: 'Components', icon: LayoutGrid, keywords: 'gallery' },
        { id: 'go:settings', label: 'Settings', icon: Settings, keywords: 'settings appearance', shortcut: ['Ctrl', ','] },
      ],
    },
    {
      label: 'Theme',
      items: [
        { id: 'theme:light', label: 'Light theme', icon: Sun, keywords: 'day' },
        { id: 'theme:dark', label: 'Dark theme', icon: Moon, keywords: 'night' },
        { id: 'theme:system', label: 'System theme', icon: Monitor, keywords: 'automatic' },
      ],
    },
  ]

  function onMenu(id: string) {
    const label = menuItems.find(item => item.id === id)?.label ?? id
    notify(`Action chosen: ${label}`, id === 'delete' ? 'danger' : 'info')
  }

  function saveDialog() {
    dialogOpen = false
    notify('Changes saved', 'success')
  }

  function onCommand(id: string) {
    const [kind, value] = id.split(':')
    if (kind === 'go' && value) navigate(value as RouteName)
    else if (value === 'light' || value === 'dark' || value === 'system') appearance.state.theme = value
  }

  // Ctrl+K or ⌘K opens the palette while this section is on screen.
  function onKey(event: KeyboardEvent) {
    if (event.key.toLowerCase() !== 'k' || !(event.ctrlKey || event.metaKey) || event.altKey) return
    event.preventDefault()
    paletteOpen = !paletteOpen
  }
</script>

<svelte:window onkeydown={onKey} />

<div class="stack">
  <GallerySection title="Dialogs" files="AppDialog · ConfirmDialog · AppSheet" layout="row">
    <AppButton onclick={() => (dialogOpen = true)}>Open a dialog</AppButton>
    <AppButton variant="danger" onclick={() => (confirmOpen = true)}>
      <Trash2 size={15} /> Delete the project…
    </AppButton>
    <AppButton onclick={() => (sheetOpen = true)}>Open a side sheet</AppButton>
  </GallerySection>

  <GallerySection title="Menus" files="DropdownMenu · ContextMenu">
    <div class="gallery-row">
      <!-- @bodyshell-example dropdown-menu -->
      <DropdownMenu items={menuItems} align="start" onselect={onMenu}>
        {#snippet trigger(props)}
          <AppButton {...props}>
            Actions menu <Ellipsis size={15} />
          </AppButton>
        {/snippet}
      </DropdownMenu>
      <!-- @bodyshell-example-end -->
    </div>
    <!-- @bodyshell-example context-menu -->
    <ContextMenu items={menuItems} onselect={onMenu}>
      {#snippet trigger(props)}
        <!-- Focusable so that the Menu key (or Shift+F10) can open the menu from the keyboard. -->
        <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
        <div {...props} class="overlays__zone" tabindex="0">
          Right click, long press or the Menu key in this area
        </div>
      {/snippet}
    </ContextMenu>
    <!-- @bodyshell-example-end -->
  </GallerySection>

  <GallerySection title="Popovers" files="AppPopover · HoverCard · AppTooltip" layout="row">
    <!-- @bodyshell-example popover -->
    <AppPopover align="start" width="260px">
      {#snippet trigger(props)}
        <AppButton {...props}>Dimensions…</AppButton>
      {/snippet}
      {#snippet children(close)}
        <div class="gallery-stack">
          <TextField bind:value={width} label="Width" />
          <TextField bind:value={height} label="Height" />
          <AppButton variant="primary" size="sm" onclick={close}>Apply</AppButton>
        </div>
      {/snippet}
    </AppPopover>
    <!-- @bodyshell-example-end -->
    <!-- @bodyshell-example hover-card -->
    <HoverCard align="start">
      {#snippet trigger(props)}
        <a {...props} class="overlays__link" href="#/settings/about">@camille</a>
      {/snippet}
      <div class="overlays__profile">
        <AppAvatar name="Camille Durand" size="sm" />
        <div>
          <p class="overlays__name">Camille Durand</p>
          <p class="gallery-note">Designs the interface. Member since 2024.</p>
        </div>
      </div>
    </HoverCard>
    <!-- @bodyshell-example-end -->
    <!-- @bodyshell-example tooltip -->
    <AppTooltip text="A tooltip on hover or focus" side="bottom">
      {#snippet trigger(props)}
        <AppButton {...props}>Tooltip</AppButton>
      {/snippet}
    </AppTooltip>
    <!-- @bodyshell-example-end -->
    <AppButton onclick={() => notify('Copied to the clipboard', 'success')}>
      Notification
    </AppButton>
  </GallerySection>

  <GallerySection title="Command palette" files="CommandPalette" layout="row">
    <AppButton onclick={() => (paletteOpen = true)}>Open the palette</AppButton>
    <span class="gallery-row overlays__keys">
      <KbdKey>Ctrl</KbdKey>
      <KbdKey>K</KbdKey>
    </span>
    <p class="gallery-note">The commands change the page or the theme.</p>
  </GallerySection>

  <!-- @bodyshell-example dialog -->
  <AppDialog
    bind:open={dialogOpen}
    title="Rename the project"
    description="The blur behind the dialog follows the Settings › Appearance setting."
  >
    <TextField bind:value={name} label="Name" />
    {#snippet footer()}
      <AppButton variant="ghost" onclick={() => (dialogOpen = false)}>Cancel</AppButton>
      <AppButton variant="primary" onclick={saveDialog}>Save</AppButton>
    {/snippet}
  </AppDialog>
  <!-- @bodyshell-example-end -->

  <!-- @bodyshell-example confirm-dialog -->
  <ConfirmDialog
    bind:open={confirmOpen}
    title="Delete “Bodyshell”?"
    description="The project and its 128 files will be deleted. This cannot be undone."
    confirmLabel="Delete"
    danger
    onconfirm={() => notify('Project deleted', 'danger')}
  />
  <!-- @bodyshell-example-end -->

  <!-- @bodyshell-example sheet -->
  <AppSheet
    bind:open={sheetOpen}
    title="Notifications"
    description="A panel that slides in from an edge of the window."
  >
    <div class="gallery-stack">
      <div class="setting-row">
        <span class="setting-row__label">Desktop alerts</span>
        <SwitchControl bind:checked={alerts} label="Desktop alerts" />
      </div>
      <div class="setting-row">
        <span class="setting-row__label">Sounds</span>
        <SwitchControl bind:checked={sounds} label="Sounds" />
      </div>
    </div>
    {#snippet footer()}
      <AppButton variant="primary" onclick={() => (sheetOpen = false)}>Done</AppButton>
    {/snippet}
  </AppSheet>
  <!-- @bodyshell-example-end -->

  <!-- @bodyshell-example command-palette -->
  <CommandPalette bind:open={paletteOpen} groups={commands} onselect={onCommand} />
  <!-- @bodyshell-example-end -->
</div>

<style>
  .overlays__zone {
    display: grid;
    min-height: 84px;
    padding: 12px;
    border: 1px dashed hsl(var(--line));
    border-radius: var(--radius);
    color: hsl(var(--muted));
    font-size: 0.86rem;
    place-items: center;
    text-align: center;
  }

  .overlays__zone:focus-visible {
    outline: 2px solid hsl(var(--accent) / 70%);
    outline-offset: 2px;
  }

  .overlays__link {
    border-radius: 4px;
    color: hsl(var(--fg));
    font-size: 0.9rem;
    font-weight: 500;
    text-underline-offset: 3px;
  }

  .overlays__keys {
    gap: 4px;
  }

  /* The card's content is drawn in a portal, but written here: these rules still reach it. */
  .overlays__profile {
    display: flex;
    align-items: flex-start;
    gap: 10px;
  }

  .overlays__name {
    margin: 0 0 2px;
    font-size: 0.9rem;
    font-weight: 600;
  }
</style>
