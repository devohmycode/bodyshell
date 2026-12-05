<script setup lang="ts">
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
} from '@lucide/vue'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import AppAvatar from '@/components/ui/AppAvatar.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppPopover from '@/components/ui/AppPopover.vue'
import AppSheet from '@/components/ui/AppSheet.vue'
import AppTooltip from '@/components/ui/AppTooltip.vue'
import CommandPalette, { type CommandGroup } from '@/components/ui/CommandPalette.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import ContextMenu from '@/components/ui/ContextMenu.vue'
import DropdownMenu, { type MenuItem } from '@/components/ui/DropdownMenu.vue'
import HoverCard from '@/components/ui/HoverCard.vue'
import KbdKey from '@/components/ui/KbdKey.vue'
import NotificationCenter from '@/components/ui/NotificationCenter.vue'
import NotificationList from '@/components/ui/NotificationList.vue'
import { createNotificationStore, type NewNotification } from '@/components/ui/shared/notifications'
import { useNotifications } from '@/components/ui/shared/use-notifications'
import SwitchControl from '@/components/ui/SwitchControl.vue'
import TextField from '@/components/ui/TextField.vue'
import { useToasts } from '@/composables/useToasts'
import { useAppearanceStore } from '@/stores/appearance'
import GallerySection from './GallerySection.vue'

const { notify } = useToasts()
const router = useRouter()
const store = useAppearanceStore()

const name = ref('Untitled project')
const width = ref('1280')
const height = ref('720')
const dialogOpen = ref(false)
const confirmOpen = ref(false)
const sheetOpen = ref(false)
const paletteOpen = ref(false)
const alerts = ref(true)
const sounds = ref(false)

const showHidden = ref(true)
const menuItems = computed<MenuItem[]>(() => [
  { id: 'rename', label: 'Rename', icon: Pencil, shortcut: ['F2'] },
  { id: 'duplicate', label: 'Duplicate', icon: Copy, shortcut: ['Ctrl', 'D'] },
  { id: 'move', label: 'Move to another folder', disabled: true },
  { id: 'hidden', label: 'Show hidden files', checked: showHidden.value, separated: true },
  { id: 'delete', label: 'Delete', icon: Trash2, danger: true, separated: true, shortcut: ['Del'] },
])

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
  if (id === 'hidden') {
    showHidden.value = !showHidden.value
    notify(showHidden.value ? 'Hidden files shown' : 'Hidden files left out')
    return
  }
  const label = menuItems.value.find(item => item.id === id)?.label ?? id
  notify(`Action chosen: ${label}`, id === 'delete' ? 'danger' : 'info')
}

function archive() {
  notify('Message archived', 'info', {
    action: { label: 'Undo', run: () => notify('Message restored', 'success') },
  })
}

function saveDialog() {
  dialogOpen.value = false
  notify('Changes saved', 'success')
}

function onCommand(id: string) {
  const [kind, value] = id.split(':')
  if (kind === 'go' && value) void router.push({ name: value })
  else if (value === 'light' || value === 'dark' || value === 'system') store.state.theme = value
}

// Ctrl+K or ⌘K opens the palette while this section is on screen.
function onKey(event: KeyboardEvent) {
  if (event.key.toLowerCase() !== 'k' || !(event.ctrlKey || event.metaKey) || event.altKey) return
  event.preventDefault()
  paletteOpen.value = !paletteOpen.value
}

// Notifications that came before the page opened: two today, unread, and two older, read.
const HOUR = 3_600_000
function sampleNotifications(now: number): NewNotification[] {
  return [
    {
      title: 'Render finished',
      body: 'intro.mp4 is ready to download.',
      tone: 'success',
      at: now - 0.2 * HOUR,
      actions: [{ id: 'open', label: 'Open' }],
    },
    {
      title: 'Ada Martin mentioned you',
      body: '“Can you check the voice of scene 3?”',
      at: now - 1.5 * HOUR,
      actions: [{ id: 'reply', label: 'Reply' }],
    },
    { title: 'Quota at 80%', body: 'Your images will slow down at 100%.', tone: 'danger', at: now - 26 * HOUR, read: true },
    { title: 'Version 2.4 is out', at: now - 74 * HOUR, read: true },
  ]
}

// One store for the page: the bell and the list below show the same notifications. One added with the
// toast option also shows as a toast.
const notifications = createNotificationStore({
  toast: item => notify(item.title, item.tone),
  initial: sampleNotifications(Date.now()),
})
const notificationItems = useNotifications(notifications)

function onNotificationAction(id: string, action: string) {
  const title = notificationItems.value.find(item => item.id === id)?.title ?? id
  notify(`${action}: ${title}`)
}

onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <div class="stack">
    <GallerySection title="Dialogs" files="AppDialog · ConfirmDialog · AppSheet" layout="row">
      <!-- @bodyshell-example button -->
      <AppButton @click="dialogOpen = true">Open a dialog</AppButton>
      <AppButton variant="danger" @click="confirmOpen = true">
        <Trash2 :size="15" /> Delete the project…
      </AppButton>
      <AppButton @click="sheetOpen = true">Open a side sheet</AppButton>
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection title="Menus" files="DropdownMenu · ContextMenu">
      <div class="gallery-row">
        <!-- @bodyshell-example dropdown-menu -->
        <DropdownMenu :items="menuItems" align="start" @select="onMenu">
          <AppButton>
            Actions menu <Ellipsis :size="15" />
          </AppButton>
        </DropdownMenu>
        <!-- @bodyshell-example-end -->
      </div>
      <!-- @bodyshell-example context-menu -->
      <ContextMenu :items="menuItems" @select="onMenu">
        <div class="overlays__zone" tabindex="0">
          Right click, long press or the Menu key in this area
        </div>
      </ContextMenu>
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection title="Popovers" files="AppPopover · HoverCard · AppTooltip" layout="row">
      <!-- @bodyshell-example popover -->
      <AppPopover align="start" width="260px">
        <AppButton>Dimensions…</AppButton>
        <template #content="{ close }">
          <div class="gallery-stack">
            <TextField v-model="width" label="Width" />
            <TextField v-model="height" label="Height" />
            <AppButton variant="primary" size="sm" @click="close">Apply</AppButton>
          </div>
        </template>
      </AppPopover>
      <!-- @bodyshell-example-end -->
      <!-- @bodyshell-example hover-card -->
      <HoverCard align="start">
        <a class="overlays__link" href="#/settings/about">@camille</a>
        <template #content>
          <div class="overlays__profile">
            <AppAvatar name="Camille Durand" size="sm" />
            <div>
              <p class="overlays__name">Camille Durand</p>
              <p class="gallery-note">Designs the interface. Member since 2024.</p>
            </div>
          </div>
        </template>
      </HoverCard>
      <!-- @bodyshell-example-end -->
      <AppTooltip text="A tooltip on hover or focus" side="bottom">
        <AppButton>Tooltip</AppButton>
      </AppTooltip>
    </GallerySection>

    <GallerySection title="Toasts" files="ToastHost" layout="row">
      <AppButton @click="notify('A new version is ready')">Information</AppButton>
      <AppButton @click="notify('Copied to the clipboard', 'success')">Success</AppButton>
      <AppButton @click="notify('The disk is almost full', 'warning')">Warning</AppButton>
      <AppButton @click="notify('The upload failed', 'danger')">Error</AppButton>
      <AppButton @click="archive">With an action</AppButton>
      <p class="gallery-note">A toast stays while the pointer or the focus is on it.</p>
    </GallerySection>

    <GallerySection title="Command palette" files="CommandPalette" layout="row">
      <AppButton @click="paletteOpen = true">Open the palette</AppButton>
      <span class="gallery-row overlays__keys">
        <KbdKey>Ctrl</KbdKey>
        <KbdKey>K</KbdKey>
      </span>
      <p class="gallery-note">The commands change the page or the theme.</p>
    </GallerySection>

    <GallerySection title="Notifications" files="NotificationCenter · NotificationList">
      <div class="gallery-row">
        <!-- @bodyshell-example notification-center -->
        <!-- The store is the application's; the bell counts its unread notifications. -->
        <NotificationCenter :store="notifications" @action="onNotificationAction" />
        <!-- @bodyshell-example-end -->
        <AppButton @click="notifications.add({ title: 'Export started', body: 'The project goes out as a zip.' })">
          Add a notification
        </AppButton>
        <AppButton
          @click="notifications.add({ title: 'Upload failed', body: 'The server refused scan.pdf.', tone: 'danger' }, { toast: true })"
        >
          Add one shown as a toast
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
      title="Rename the project"
      description="The blur behind the dialog follows the Settings › Appearance setting."
    >
      <TextField v-model="name" label="Name" />
      <template #footer>
        <AppButton variant="ghost" @click="dialogOpen = false">Cancel</AppButton>
        <AppButton variant="primary" @click="saveDialog">Save</AppButton>
      </template>
    </AppDialog>
    <!-- @bodyshell-example-end -->

    <!-- @bodyshell-example confirm-dialog -->
    <ConfirmDialog
      v-model:open="confirmOpen"
      title="Delete “Bodyshell”?"
      description="The project and its 128 files will be deleted. This cannot be undone."
      confirm-label="Delete"
      danger
      @confirm="notify('Project deleted', 'danger')"
    />
    <!-- @bodyshell-example-end -->

    <!-- @bodyshell-example sheet -->
    <AppSheet
      v-model:open="sheetOpen"
      title="Notifications"
      description="A panel that slides in from an edge of the window."
    >
      <div class="gallery-stack">
        <div class="setting-row">
          <span class="setting-row__label">Desktop alerts</span>
          <SwitchControl v-model="alerts" label="Desktop alerts" />
        </div>
        <div class="setting-row">
          <span class="setting-row__label">Sounds</span>
          <SwitchControl v-model="sounds" label="Sounds" />
        </div>
      </div>
      <template #footer>
        <AppButton variant="primary" @click="sheetOpen = false">Done</AppButton>
      </template>
    </AppSheet>
    <!-- @bodyshell-example-end -->

    <!-- @bodyshell-example command-palette -->
    <CommandPalette v-model:open="paletteOpen" :groups="commands" @select="onCommand" />
    <!-- @bodyshell-example-end -->
  </div>
</template>

<style scoped>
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
