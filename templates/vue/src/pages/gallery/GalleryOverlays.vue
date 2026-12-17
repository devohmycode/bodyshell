<script setup lang="ts">
import { Check, Copy, Ellipsis, House, LayoutGrid, Monitor, Moon, Pencil, Settings, Sun, Trash2 } from '@lucide/vue'
import { type Component, computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import AppAvatar from '@/components/ui/AppAvatar.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppPopover from '@/components/ui/AppPopover.vue'
import AppSheet from '@/components/ui/AppSheet.vue'
import AppTooltip from '@/components/ui/AppTooltip.vue'
import CommandPalette from '@/components/ui/CommandPalette.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import ContextMenu, { type ContextMenuEntry } from '@/components/ui/ContextMenu.vue'
import DropdownMenu, { type MenuItem } from '@/components/ui/DropdownMenu.vue'
import HoverCard from '@/components/ui/HoverCard.vue'
import KbdKey from '@/components/ui/KbdKey.vue'
import NotificationCenter from '@/components/ui/NotificationCenter.vue'
import NotificationList from '@/components/ui/NotificationList.vue'
import {
  createCommandCatalog,
  createCommandMemory,
  createShortcutRouter,
  formatShortcut,
  sameShortcut,
  shortcutText,
} from '@/components/ui/shared/commands'
import { createNotificationStore, type NewNotification } from '@/components/ui/shared/notifications'
import { useNotifications } from '@/components/ui/shared/use-notifications'
import SwitchControl from '@/components/ui/SwitchControl.vue'
import TextField from '@/components/ui/TextField.vue'
import { useToasts } from '@/composables/useToasts'
import { useAppearanceStore } from '@/stores/appearance'
import GallerySection from './GallerySection.vue'

const { t } = useI18n()
const { notify } = useToasts()
const router = useRouter()
const store = useAppearanceStore()

const name = ref(t('gallery.overlays.dialog.nameValue'))
const width = ref('1280')
const height = ref('720')
const dialogOpen = ref(false)
const confirmOpen = ref(false)
const sheetOpen = ref(false)
const paletteOpen = ref(false)
const alerts = ref(true)
const sounds = ref(false)

const showHidden = ref(true)
const extensions = ref(true)
const layout = ref('grid')
const samples = ['brief', 'notes', 'draft'] as const
type FileId = (typeof samples)[number]
const files = ref<FileId[]>([...samples])
const selected = ref<FileId[]>(['brief'])
const fileArea = ref<HTMLElement>()
const actions = ref<{ $el: HTMLElement }>()
const deleteOpen = ref(false)
const pending = ref<FileId[]>([])
let targets: FileId[] = []
let opener: HTMLElement | null = null

const fileName = (id: FileId) => t(`gallery.overlays.menus.files.${id}`)
const names = (ids: FileId[]) => ids.map(fileName).join(', ')
const selectionLabel = computed(() => t('gallery.overlays.menus.selected', { names: names(selected.value) }))

function toggleFile(id: FileId) {
  if (!selected.value.includes(id)) selected.value.push(id)
  else if (selected.value.length > 1) selected.value = selected.value.filter((file) => file !== id)
}

function targetSelection(id?: FileId) {
  opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
  if (id && !selected.value.includes(id)) selected.value = [id]
  targets = [...selected.value]
}

function validSelection(ids: FileId[]) {
  const valid =
    ids.length === selected.value.length && ids.every((id) => files.value.includes(id) && selected.value.includes(id))
  if (!valid) notify(t('gallery.overlays.menus.changed'), 'warning')
  return valid
}

function selectContext(id: string) {
  if (!validSelection(targets)) return
  if (!catalog.value.run('gallery', 'context', id)) catalog.value.run('view', 'context', id)
}

function selectAction(id: string) {
  opener = actions.value?.$el ?? null
  catalog.value.run('gallery', 'dropdown', id)
}

function onDeleteOpen(value: boolean) {
  deleteOpen.value = value
  if (!value) void nextTick(() => opener?.focus({ preventScroll: true }))
}

function confirmDelete() {
  const ids = pending.value
  if (!ids.length || !validSelection(ids)) return
  const index = files.value.findIndex((id) => ids.includes(id))
  files.value = files.value.filter((id) => !ids.includes(id))
  const next = files.value[Math.min(index, files.value.length - 1)]
  selected.value = next ? [next] : []
  notify(t('gallery.overlays.menus.deleted', { names: names(ids) }), 'danger')
  void nextTick(() => fileArea.value?.querySelector<HTMLElement>('[aria-pressed="true"], [data-restore]')?.focus())
}

function restoreSamples() {
  files.value = [...samples]
  selected.value = ['brief']
  void nextTick(() => fileArea.value?.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus())
}

const catalog = computed(() => {
  const page = { scope: 'pages', surfaces: ['palette'], group: t('gallery.overlays.palette.groups.go') } as const
  const theme = { ...page, scope: 'theme', group: t('gallery.overlays.palette.groups.theme') }
  const menu = {
    scope: 'gallery',
    surfaces: ['dropdown', 'context'],
    group: t('gallery.overlays.sections.menus'),
  } as const
  const view = { scope: 'view', surfaces: ['context'], group: t('gallery.overlays.menus.view') } as const
  const rename = t('gallery.overlays.menus.rename')

  return createCommandCatalog<Component>([
    { ...page, id: 'go:home', label: t('pages.home'), icon: House, run: () => void router.push({ name: 'home' }) },
    {
      ...page,
      id: 'go:components',
      label: t('pages.components'),
      icon: LayoutGrid,
      keywords: t('gallery.overlays.palette.keywords.components'),
      run: () => void router.push({ name: 'components' }),
    },
    {
      ...page,
      id: 'go:settings',
      label: t('pages.settings'),
      icon: Settings,
      shortcut: ['Mod', ','],
      keywords: t('gallery.overlays.palette.keywords.settings'),
      run: () => void router.push({ name: 'settings' }),
    },
    {
      ...theme,
      id: 'theme:light',
      label: t('gallery.overlays.palette.themes.light'),
      icon: Sun,
      keywords: t('gallery.overlays.palette.keywords.light'),
      run: () => {
        store.state.theme = 'light'
      },
    },
    {
      ...theme,
      id: 'theme:dark',
      label: t('gallery.overlays.palette.themes.dark'),
      icon: Moon,
      keywords: t('gallery.overlays.palette.keywords.dark'),
      run: () => {
        store.state.theme = 'dark'
      },
    },
    {
      ...theme,
      id: 'theme:system',
      label: t('gallery.overlays.palette.themes.system'),
      icon: Monitor,
      keywords: t('gallery.overlays.palette.keywords.system'),
      run: () => {
        store.state.theme = 'system'
      },
    },
    {
      ...menu,
      id: 'rename',
      label: rename,
      available: () => selected.value.length === 1,
      run: () => notify(t('gallery.overlays.menus.chosen', { action: rename })),
      icon: Pencil,
      shortcut: ['F2'],
      surfaces: ['dropdown', 'context', 'palette'],
    },
    {
      ...menu,
      id: 'duplicate',
      label: t('gallery.overlays.menus.duplicate'),
      icon: Copy,
      shortcut: ['Mod', 'D'],
      available: () => selected.value.length > 0,
      run: () => notify(t('gallery.overlays.menus.duplicated', { names: names(selected.value) })),
    },
    { ...menu, id: 'move', label: t('gallery.overlays.menus.move'), available: () => false, run: () => {} },
    {
      ...view,
      id: 'extensions',
      label: t('gallery.overlays.menus.extensions'),
      checked: () => extensions.value,
      run: () => {
        extensions.value = !extensions.value
      },
    },
    {
      ...view,
      id: 'list',
      label: t('gallery.overlays.menus.list'),
      run: () => {
        layout.value = 'list'
      },
    },
    {
      ...view,
      id: 'grid',
      label: t('gallery.overlays.menus.grid'),
      run: () => {
        layout.value = 'grid'
      },
    },
    {
      ...menu,
      id: 'hidden',
      label: t('gallery.overlays.menus.hidden'),
      checked: () => showHidden.value,
      separated: true,
      run: () => {
        showHidden.value = !showHidden.value
        notify(showHidden.value ? t('gallery.overlays.menus.hiddenShown') : t('gallery.overlays.menus.hiddenLeft'))
      },
    },
    {
      ...menu,
      id: 'delete',
      label: t('gallery.overlays.menus.delete'),
      danger: true,
      available: () => selected.value.length > 0,
      run: () => {
        pending.value = [...selected.value]
        void nextTick(() => {
          deleteOpen.value = true
        })
      },
      icon: Trash2,
      separated: true,
      shortcut: ['Del'],
    },
  ])
})

// The names of keys in the language of the moment. Mod is ⌘ on a Mac and Ctrl elsewhere.
const keyNames = computed(() => ({
  ctrl: t('controls.commandPalette.keys.ctrl'),
  alt: t('controls.commandPalette.keys.alt'),
  shift: t('controls.commandPalette.keys.shift'),
  meta: t('controls.commandPalette.keys.meta'),
  delete: t('controls.commandPalette.keys.delete'),
  backspace: t('controls.commandPalette.keys.backspace'),
  enter: t('controls.commandPalette.keys.enter'),
  escape: t('controls.commandPalette.keys.escape'),
  space: t('controls.commandPalette.keys.space'),
}))
const PALETTE_SHORTCUT = ['Mod', 'K']
const paletteKeys = computed(() => formatShortcut(PALETTE_SHORTCUT, { names: keyNames.value }))

function explain(item: MenuItem) {
  if (item.id === 'move') item.reason = t('gallery.overlays.menus.noFolder')
  if (item.id === 'rename') item.reason = t('gallery.overlays.menus.single')
  // A menu joins the keys with +: it gets the shortcut as the platform writes it, in one piece.
  if (item.shortcut) item.shortcut = [shortcutText(item.shortcut, { names: keyNames.value })]
  return item
}

const menuItems = computed(() => catalog.value.items('gallery', 'dropdown').map(explain))
const contextItems = computed<ContextMenuEntry[]>(() => {
  const items = catalog.value.items('gallery', 'context').map(explain)
  const view = catalog.value.items('view', 'context')
  const submenu = {
    id: 'view',
    label: t('gallery.overlays.menus.view'),
    children: view.filter((item) => item.checked !== undefined),
    choices: view.filter((item) => item.checked === undefined),
    choice: layout.value,
  }
  return items.flatMap((item) => (item.id === 'delete' ? [submenu, item] : [item]))
})
// The palette's scopes, its favourites and history, by command ID only.
const COMMANDS_KEY = 'bodyshell-ui.commands'
const scopes = ['pages', 'theme', 'gallery'] as const
const paletteFilter = ref('all')
const paletteFilters = computed(() => [
  { id: 'all', label: t('gallery.overlays.palette.groups.all') },
  { id: 'pages', label: t('gallery.overlays.palette.groups.go') },
  { id: 'theme', label: t('gallery.overlays.palette.groups.theme') },
  { id: 'gallery', label: t('gallery.overlays.sections.menus') },
])
const commands = computed(() =>
  scopes
    .filter((scope) => paletteFilter.value === 'all' || paletteFilter.value === scope)
    .flatMap((scope) => catalog.value.groups(scope)),
)
const allowed = computed(() => scopes.flatMap((scope) => catalog.value.items(scope, 'palette').map((item) => item.id)))
function browserStorage() {
  try {
    return window.localStorage
  } catch {
    return undefined
  }
}
const memory = createCommandMemory(browserStorage(), COMMANDS_KEY)
const remembered = ref(memory.read(allowed.value))

function runFromPalette(id: string) {
  if (scopes.some((scope) => catalog.value.run(scope, 'palette', id)))
    remembered.value = memory.record(id, allowed.value)
}

function archive() {
  notify(t('gallery.overlays.toasts.archived'), 'info', {
    action: {
      label: t('gallery.overlays.toasts.undo'),
      run: () => notify(t('gallery.overlays.toasts.restored'), 'success'),
    },
  })
}

function saveDialog() {
  dialogOpen.value = false
  notify(t('gallery.overlays.dialog.saved'), 'success')
}

// One key runs one action at most. The open palette holds the keys and closes on Ctrl+K or ⌘K; another open
// dialog or menu holds them too. Then the files while they have the focus, then the page, which opens the
// palette, then the app, which goes to the settings. Fields keep the keys that edit text.
const shortcuts = createShortcutRouter()
const isPalette = (keys: readonly string[]) => sameShortcut(keys, PALETTE_SHORTCUT, shortcuts.platform)
const scoped = (scope: string) => ({
  claims: (keys: readonly string[]) => catalog.value.binds(scope, keys),
  run: (keys: readonly string[]) => catalog.value.runShortcut(scope, keys),
})
const bindings = [
  shortcuts.add({ layer: 'app', ...scoped('pages') }),
  shortcuts.add({
    layer: 'page',
    claims: isPalette,
    run: () => {
      paletteOpen.value = true
      return true
    },
  }),
  shortcuts.add({ layer: 'component', element: () => fileArea.value, ...scoped('gallery') }),
  shortcuts.add({
    layer: 'dialog',
    active: () => paletteOpen.value,
    claims: isPalette,
    run: () => {
      paletteOpen.value = false
      return true
    },
  }),
]
let stopListening = () => {}

// Notifications that came before the page opened: two today, unread, and two older, read. They are
// written in the language of the moment, as notifications an application receives would be.
const HOUR = 3_600_000
function sampleNotifications(now: number): NewNotification[] {
  return [
    {
      title: t('gallery.overlays.notifications.render.title'),
      body: t('gallery.overlays.notifications.render.body'),
      tone: 'success',
      at: now - 0.2 * HOUR,
      actions: [{ id: 'open', label: t('gallery.overlays.notifications.open') }],
    },
    {
      title: t('gallery.overlays.notifications.mention.title'),
      body: t('gallery.overlays.notifications.mention.body'),
      at: now - 1.5 * HOUR,
      actions: [{ id: 'reply', label: t('gallery.overlays.notifications.reply') }],
    },
    {
      title: t('gallery.overlays.notifications.quota.title'),
      body: t('gallery.overlays.notifications.quota.body'),
      tone: 'danger',
      at: now - 26 * HOUR,
      read: true,
    },
    { title: t('gallery.overlays.notifications.release'), at: now - 74 * HOUR, read: true },
  ]
}

// One store for the page: the bell and the list below show the same notifications. One added with the
// toast option also shows as a toast.
const notifications = createNotificationStore({
  toast: (item) => notify(item.title, item.tone),
  initial: sampleNotifications(Date.now()),
})
const notificationItems = useNotifications(notifications)

function onNotificationAction(id: string, action: string) {
  const item = notificationItems.value.find((entry) => entry.id === id)
  const label = item?.actions?.find((entry) => entry.id === action)?.label ?? action
  notify(t('gallery.overlays.notifications.action', { action: label, title: item?.title ?? id }))
}

function addNotification() {
  notifications.add({
    title: t('gallery.overlays.notifications.export.title'),
    body: t('gallery.overlays.notifications.export.body'),
  })
}

function addToastNotification() {
  notifications.add(
    {
      title: t('gallery.overlays.notifications.failed.title'),
      body: t('gallery.overlays.notifications.failed.body'),
      tone: 'danger',
    },
    { toast: true },
  )
}

onMounted(() => {
  stopListening = shortcuts.listen()
})
onBeforeUnmount(() => {
  stopListening()
  for (const remove of bindings) remove()
})
</script>

<template>
  <div class="stack">
    <GallerySection
      :title="t('gallery.overlays.sections.dialogs')"
      files="AppDialog · ConfirmDialog · AppSheet"
      layout="row"
    >
      <!-- @bodyshell-example button -->
      <AppButton @click="dialogOpen = true">{{ t('gallery.overlays.dialogs.open') }}</AppButton>
      <AppButton variant="danger" @click="confirmOpen = true">
        <Trash2 :size="15" /> {{ t('gallery.overlays.dialogs.deleteProject') }}
      </AppButton>
      <AppButton @click="sheetOpen = true">{{ t('gallery.overlays.dialogs.openSheet') }}</AppButton>
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection :title="t('gallery.overlays.sections.menus')" files="DropdownMenu · ContextMenu">
      <div v-if="files.length" class="gallery-row">
        <!-- @bodyshell-example dropdown-menu -->
        <DropdownMenu :items="menuItems" align="start" @select="selectAction">
          <AppButton ref="actions"> {{ t('gallery.overlays.menus.trigger') }} <Ellipsis :size="15" /> </AppButton>
        </DropdownMenu>
        <!-- @bodyshell-example-end -->
      </div>
      <!-- @bodyshell-example context-menu -->
      <div ref="fileArea" class="overlays__zone">
        <template v-if="files.length">
          <ContextMenu :items="contextItems" :label="selectionLabel" @open="targetSelection()" @select="selectContext">
            <div class="overlays__hint" tabindex="0" aria-haspopup="menu">{{ t('gallery.overlays.menus.zone') }}</div>
          </ContextMenu>
          <div
            class="overlays__files"
            :class="{ 'overlays__files--list': layout === 'list' }"
            role="group"
            :aria-label="t('gallery.overlays.menus.select')"
          >
            <ContextMenu
              v-for="file in files"
              :key="file"
              :items="contextItems"
              :label="selectionLabel"
              @open="targetSelection(file)"
              @select="selectContext"
            >
              <AppButton
                :aria-pressed="selected.includes(file)"
                aria-haspopup="menu"
                :variant="selected.includes(file) ? 'primary' : 'outline'"
                @click="toggleFile(file)"
              >
                <Check v-if="selected.includes(file)" :size="14" aria-hidden="true" />
                {{ extensions ? fileName(file) : fileName(file).split('.')[0] }}
              </AppButton>
            </ContextMenu>
          </div>
          <p class="gallery-note" role="status">{{ selectionLabel }}</p>
        </template>
        <AppButton v-if="files.length < samples.length" data-restore @click="restoreSamples">
          {{ t('gallery.overlays.menus.restore') }}
        </AppButton>
      </div>
      <ConfirmDialog
        :open="deleteOpen"
        @update:open="onDeleteOpen"
        :title="t('gallery.overlays.menus.deleteTitle')"
        :description="t('gallery.overlays.menus.deleteBody', { names: names(pending) })"
        :confirm-label="t('gallery.overlays.menus.delete')"
        danger
        @confirm="confirmDelete"
      />
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection
      :title="t('gallery.overlays.sections.popovers')"
      files="AppPopover · HoverCard · AppTooltip"
      layout="row"
    >
      <!-- @bodyshell-example popover -->
      <AppPopover align="start" width="260px">
        <AppButton>{{ t('gallery.overlays.popovers.dimensions') }}</AppButton>
        <template #content="{ close }">
          <div class="gallery-stack">
            <TextField v-model="width" :label="t('gallery.overlays.popovers.width')" />
            <TextField v-model="height" :label="t('gallery.overlays.popovers.height')" />
            <AppButton variant="primary" size="sm" @click="close">{{ t('gallery.overlays.popovers.apply') }}</AppButton>
          </div>
        </template>
      </AppPopover>
      <!-- @bodyshell-example-end -->
      <!-- @bodyshell-example hover-card -->
      <HoverCard align="start">
        <a class="overlays__link" href="#/settings/about">{{ t('gallery.overlays.popovers.handle') }}</a>
        <template #content>
          <div class="overlays__profile">
            <AppAvatar :name="t('gallery.overlays.popovers.name')" size="sm" />
            <div>
              <p class="overlays__name">{{ t('gallery.overlays.popovers.name') }}</p>
              <p class="gallery-note">{{ t('gallery.overlays.popovers.bio') }}</p>
            </div>
          </div>
        </template>
      </HoverCard>
      <!-- @bodyshell-example-end -->
      <AppTooltip :text="t('gallery.overlays.popovers.tooltip')" side="bottom">
        <AppButton>{{ t('gallery.overlays.popovers.tooltipButton') }}</AppButton>
      </AppTooltip>
    </GallerySection>

    <GallerySection :title="t('gallery.overlays.sections.toasts')" files="ToastHost" layout="row">
      <AppButton @click="notify(t('gallery.overlays.toasts.infoText'))">{{
        t('gallery.overlays.toasts.info')
      }}</AppButton>
      <AppButton @click="notify(t('gallery.overlays.toasts.successText'), 'success')">{{
        t('gallery.overlays.toasts.success')
      }}</AppButton>
      <AppButton @click="notify(t('gallery.overlays.toasts.warningText'), 'warning')">{{
        t('gallery.overlays.toasts.warning')
      }}</AppButton>
      <AppButton @click="notify(t('gallery.overlays.toasts.errorText'), 'danger')">{{
        t('gallery.overlays.toasts.error')
      }}</AppButton>
      <AppButton @click="archive">{{ t('gallery.overlays.toasts.withAction') }}</AppButton>
      <p class="gallery-note">{{ t('gallery.overlays.toasts.hint') }}</p>
    </GallerySection>

    <GallerySection :title="t('gallery.overlays.sections.palette')" files="CommandPalette" layout="row">
      <AppButton @click="paletteOpen = true">{{ t('gallery.overlays.palette.open') }}</AppButton>
      <span class="gallery-row overlays__keys">
        <KbdKey v-for="key in paletteKeys" :key="key">{{ key }}</KbdKey>
      </span>
      <p class="gallery-note">{{ t('gallery.overlays.palette.hint') }}</p>
    </GallerySection>

    <GallerySection :title="t('gallery.overlays.sections.notifications')" files="NotificationCenter · NotificationList">
      <div class="gallery-row">
        <!-- @bodyshell-example notification-center -->
        <!-- The store is the application's; the bell counts its unread notifications. -->
        <NotificationCenter :store="notifications" @action="onNotificationAction" />
        <!-- @bodyshell-example-end -->
        <AppButton @click="addNotification">
          {{ t('gallery.overlays.notifications.add') }}
        </AppButton>
        <AppButton @click="addToastNotification">
          {{ t('gallery.overlays.notifications.addToast') }}
        </AppButton>
      </div>
      <!-- @bodyshell-example notification-list -->
      <NotificationList
        class="overlays__notifications"
        :items="notificationItems"
        @mark-read="notifications.markRead"
        @mark-all-read="notifications.markAllRead"
        @remove="notifications.remove"
        @action="onNotificationAction"
      />
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <!-- @bodyshell-example dialog -->
    <AppDialog
      v-model:open="dialogOpen"
      :title="t('gallery.overlays.dialog.title')"
      :description="t('gallery.overlays.dialog.description')"
    >
      <TextField v-model="name" :label="t('gallery.overlays.dialog.name')" />
      <template #footer>
        <AppButton variant="ghost" @click="dialogOpen = false">{{ t('gallery.overlays.dialog.cancel') }}</AppButton>
        <AppButton variant="primary" @click="saveDialog">{{ t('gallery.overlays.dialog.save') }}</AppButton>
      </template>
    </AppDialog>
    <!-- @bodyshell-example-end -->

    <!-- @bodyshell-example confirm-dialog -->
    <ConfirmDialog
      v-model:open="confirmOpen"
      :title="t('gallery.overlays.confirm.title')"
      :description="t('gallery.overlays.confirm.description')"
      :confirm-label="t('gallery.overlays.confirm.confirm')"
      danger
      @confirm="notify(t('gallery.overlays.confirm.deleted'), 'danger')"
    />
    <!-- @bodyshell-example-end -->

    <!-- @bodyshell-example sheet -->
    <AppSheet
      v-model:open="sheetOpen"
      :title="t('gallery.overlays.sheet.title')"
      :description="t('gallery.overlays.sheet.description')"
    >
      <div class="gallery-stack">
        <div class="setting-row">
          <span class="setting-row__label">{{ t('gallery.overlays.sheet.alerts') }}</span>
          <SwitchControl v-model="alerts" :label="t('gallery.overlays.sheet.alerts')" />
        </div>
        <div class="setting-row">
          <span class="setting-row__label">{{ t('gallery.overlays.sheet.sounds') }}</span>
          <SwitchControl v-model="sounds" :label="t('gallery.overlays.sheet.sounds')" />
        </div>
      </div>
      <template #footer>
        <AppButton variant="primary" @click="sheetOpen = false">{{ t('gallery.overlays.sheet.done') }}</AppButton>
      </template>
    </AppSheet>
    <!-- @bodyshell-example-end -->

    <!-- @bodyshell-example command-palette -->
    <CommandPalette
      v-model:open="paletteOpen"
      v-model:filter="paletteFilter"
      :groups="commands"
      :favourites="[...remembered.favourites]"
      :recent="[...remembered.recent]"
      :filters="paletteFilters"
      @select="runFromPalette"
      @toggle-favourite="remembered = memory.toggleFavourite($event, allowed)"
      @clear-history="remembered = memory.clearHistory(allowed)"
    />
    <!-- @bodyshell-example-end -->
  </div>
</template>

<style scoped>
.overlays__zone {
  display: grid;
  gap: 10px;
  min-height: 84px;
  padding: 12px;
  border: 1px dashed hsl(var(--line));
  border-radius: var(--radius);
  color: hsl(var(--muted));
  font-size: 0.86rem;
  place-items: center;
  text-align: center;
}

.overlays__files {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
}

.overlays__files--list {
  flex-direction: column;
}

.overlays__hint:focus-visible {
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

.overlays__notifications {
  max-width: 448px;
  padding: 12px;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius);
}
</style>

<!-- Not scoped: the card's content is rendered in a portal. -->
<style>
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
