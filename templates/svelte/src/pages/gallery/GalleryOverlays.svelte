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
  import { t } from '@/i18n/index.svelte'
  import { notify } from '@/lib/toasts.svelte'
  import { navigate, type RouteName } from '@/router.svelte'
  import { appearance } from '@/stores/appearance.svelte'
  import GallerySection from './GallerySection.svelte'

  // The project's name starts as a sample in the language of the moment; after that, it is what was typed.
  let name = $state(t('gallery.overlays.dialog.nameValue'))
  let width = $state('1280')
  let height = $state('720')
  let dialogOpen = $state(false)
  let confirmOpen = $state(false)
  let sheetOpen = $state(false)
  let paletteOpen = $state(false)
  let alerts = $state(true)
  let sounds = $state(false)

  const menuItems: MenuItem[] = $derived([
    { id: 'rename', label: t('gallery.overlays.menus.rename'), icon: Pencil },
    { id: 'duplicate', label: t('gallery.overlays.menus.duplicate'), icon: Copy },
    {
      id: 'delete',
      label: t('gallery.overlays.menus.delete'),
      icon: Trash2,
      danger: true,
      separated: true,
    },
  ])

  const commands: CommandGroup[] = $derived([
    {
      label: t('gallery.overlays.palette.groups.go'),
      items: [
        { id: 'go:home', label: t('pages.home'), icon: House },
        {
          id: 'go:components',
          label: t('pages.components'),
          icon: LayoutGrid,
          keywords: t('gallery.overlays.palette.keywords.components'),
        },
        {
          id: 'go:settings',
          label: t('pages.settings'),
          icon: Settings,
          keywords: t('gallery.overlays.palette.keywords.settings'),
          shortcut: ['Ctrl', ','],
        },
      ],
    },
    {
      label: t('gallery.overlays.palette.groups.theme'),
      items: [
        {
          id: 'theme:light',
          label: t('gallery.overlays.palette.themes.light'),
          icon: Sun,
          keywords: t('gallery.overlays.palette.keywords.light'),
        },
        {
          id: 'theme:dark',
          label: t('gallery.overlays.palette.themes.dark'),
          icon: Moon,
          keywords: t('gallery.overlays.palette.keywords.dark'),
        },
        {
          id: 'theme:system',
          label: t('gallery.overlays.palette.themes.system'),
          icon: Monitor,
          keywords: t('gallery.overlays.palette.keywords.system'),
        },
      ],
    },
  ])

  function onMenu(id: string) {
    const label = menuItems.find((item) => item.id === id)?.label ?? id
    notify(
      t('gallery.overlays.menus.chosen', { action: label }),
      id === 'delete' ? 'danger' : 'info',
    )
  }

  function saveDialog() {
    dialogOpen = false
    notify(t('gallery.overlays.dialog.saved'), 'success')
  }

  function onCommand(id: string) {
    const [kind, value] = id.split(':')
    if (kind === 'go' && value) navigate(value as RouteName)
    else if (value === 'light' || value === 'dark' || value === 'system')
      appearance.state.theme = value
  }

  // Ctrl+K or ⌘K opens the palette while this section is on screen.
  function onKey(event: KeyboardEvent) {
    if (event.defaultPrevented || event.repeat || event.isComposing || event.shiftKey) return
    if (event.key.toLowerCase() !== 'k' || !(event.ctrlKey || event.metaKey) || event.altKey) return
    event.preventDefault()
    paletteOpen = !paletteOpen
  }
</script>

<svelte:window onkeydown={onKey} />

<div class="stack" data-gallery-commands>
  <GallerySection
    title={t('gallery.overlays.sections.dialogs')}
    files="AppDialog · ConfirmDialog · AppSheet"
    layout="row"
  >
    <AppButton onclick={() => (dialogOpen = true)}>{t('gallery.overlays.dialogs.open')}</AppButton>
    <AppButton variant="danger" onclick={() => (confirmOpen = true)}>
      <Trash2 size={15} />
      {t('gallery.overlays.dialogs.deleteProject')}
    </AppButton>
    <AppButton onclick={() => (sheetOpen = true)}
      >{t('gallery.overlays.dialogs.openSheet')}</AppButton
    >
  </GallerySection>

  <GallerySection title={t('gallery.overlays.sections.menus')} files="DropdownMenu · ContextMenu">
    <div class="gallery-row">
      <!-- @bodyshell-example dropdown-menu -->
      <DropdownMenu items={menuItems} align="start" onselect={onMenu}>
        {#snippet trigger(props)}
          <AppButton {...props}>
            {t('gallery.overlays.menus.trigger')}
            <Ellipsis size={15} />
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
          {t('gallery.overlays.menus.zone')}
        </div>
      {/snippet}
    </ContextMenu>
    <!-- @bodyshell-example-end -->
  </GallerySection>

  <GallerySection
    title={t('gallery.overlays.sections.popovers')}
    files="AppPopover · HoverCard · AppTooltip"
    layout="row"
  >
    <!-- @bodyshell-example popover -->
    <AppPopover align="start" width="260px">
      {#snippet trigger(props)}
        <AppButton {...props}>{t('gallery.overlays.popovers.dimensions')}</AppButton>
      {/snippet}
      {#snippet children(close)}
        <div class="gallery-stack">
          <TextField bind:value={width} label={t('gallery.overlays.popovers.width')} />
          <TextField bind:value={height} label={t('gallery.overlays.popovers.height')} />
          <AppButton variant="primary" size="sm" onclick={close}
            >{t('gallery.overlays.popovers.apply')}</AppButton
          >
        </div>
      {/snippet}
    </AppPopover>
    <!-- @bodyshell-example-end -->
    <!-- @bodyshell-example hover-card -->
    <HoverCard align="start">
      {#snippet trigger(props)}
        <a {...props} class="overlays__link" href="#/settings/about"
          >{t('gallery.overlays.popovers.handle')}</a
        >
      {/snippet}
      <div class="overlays__profile">
        <AppAvatar name={t('gallery.overlays.popovers.name')} size="sm" />
        <div>
          <p class="overlays__name">{t('gallery.overlays.popovers.name')}</p>
          <p class="gallery-note">{t('gallery.overlays.popovers.bio')}</p>
        </div>
      </div>
    </HoverCard>
    <!-- @bodyshell-example-end -->
    <!-- @bodyshell-example tooltip -->
    <AppTooltip text={t('gallery.overlays.popovers.tooltip')} side="bottom">
      {#snippet trigger(props)}
        <AppButton {...props}>{t('gallery.overlays.popovers.tooltipButton')}</AppButton>
      {/snippet}
    </AppTooltip>
    <!-- @bodyshell-example-end -->
    <AppButton onclick={() => notify(t('gallery.overlays.popovers.copied'), 'success')}>
      {t('gallery.overlays.popovers.notification')}
    </AppButton>
  </GallerySection>

  <GallerySection
    title={t('gallery.overlays.sections.palette')}
    files="CommandPalette"
    layout="row"
  >
    <AppButton onclick={() => (paletteOpen = true)}>{t('gallery.overlays.palette.open')}</AppButton>
    <span class="gallery-row overlays__keys">
      <KbdKey>Ctrl</KbdKey>
      <KbdKey>K</KbdKey>
    </span>
    <p class="gallery-note">{t('gallery.overlays.palette.hint')}</p>
  </GallerySection>

  <!-- @bodyshell-example dialog -->
  <AppDialog
    bind:open={dialogOpen}
    title={t('gallery.overlays.dialog.title')}
    description={t('gallery.overlays.dialog.description')}
  >
    <TextField bind:value={name} label={t('gallery.overlays.dialog.name')} />
    {#snippet footer()}
      <AppButton variant="ghost" onclick={() => (dialogOpen = false)}
        >{t('gallery.overlays.dialog.cancel')}</AppButton
      >
      <AppButton variant="primary" onclick={saveDialog}
        >{t('gallery.overlays.dialog.save')}</AppButton
      >
    {/snippet}
  </AppDialog>
  <!-- @bodyshell-example-end -->

  <!-- @bodyshell-example confirm-dialog -->
  <ConfirmDialog
    bind:open={confirmOpen}
    title={t('gallery.overlays.confirm.title')}
    description={t('gallery.overlays.confirm.description')}
    confirmLabel={t('gallery.overlays.confirm.confirm')}
    danger
    onconfirm={() => notify(t('gallery.overlays.confirm.deleted'), 'danger')}
  />
  <!-- @bodyshell-example-end -->

  <!-- @bodyshell-example sheet -->
  <AppSheet
    bind:open={sheetOpen}
    title={t('gallery.overlays.sheet.title')}
    description={t('gallery.overlays.sheet.description')}
  >
    <div class="gallery-stack">
      <div class="setting-row">
        <span class="setting-row__label">{t('gallery.overlays.sheet.alerts')}</span>
        <SwitchControl bind:checked={alerts} label={t('gallery.overlays.sheet.alerts')} />
      </div>
      <div class="setting-row">
        <span class="setting-row__label">{t('gallery.overlays.sheet.sounds')}</span>
        <SwitchControl bind:checked={sounds} label={t('gallery.overlays.sheet.sounds')} />
      </div>
    </div>
    {#snippet footer()}
      <AppButton variant="primary" onclick={() => (sheetOpen = false)}
        >{t('gallery.overlays.sheet.done')}</AppButton
      >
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
