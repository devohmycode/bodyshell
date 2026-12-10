<script setup lang="ts">
import { Copy, Ellipsis, House, LayoutGrid, Monitor, Moon, Pencil, Settings, Sun, Trash2 } from '@lucide/vue'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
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
const menuItems = computed<MenuItem[]>(() => [
  { id: 'rename', label: t('gallery.overlays.menus.rename'), icon: Pencil, shortcut: ['F2'] },
  { id: 'duplicate', label: t('gallery.overlays.menus.duplicate'), icon: Copy, shortcut: ['Ctrl', 'D'] },
  { id: 'move', label: t('gallery.overlays.menus.move'), disabled: true },
  { id: 'hidden', label: t('gallery.overlays.menus.hidden'), checked: showHidden.value, separated: true },
  {
    id: 'delete',
    label: t('gallery.overlays.menus.delete'),
    icon: Trash2,
    danger: true,
    separated: true,
    shortcut: ['Del'],
  },
])

const commands = computed<CommandGroup[]>(() => [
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
  if (id === 'hidden') {
    showHidden.value = !showHidden.value
    notify(showHidden.value ? t('gallery.overlays.menus.hiddenShown') : t('gallery.overlays.menus.hiddenLeft'))
    return
  }
  const label = menuItems.value.find((item) => item.id === id)?.label ?? id
  notify(t('gallery.overlays.menus.chosen', { action: label }), id === 'delete' ? 'danger' : 'info')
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

onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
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
      <div class="gallery-row">
        <!-- @bodyshell-example dropdown-menu -->
        <DropdownMenu :items="menuItems" align="start" @select="onMenu">
          <AppButton> {{ t('gallery.overlays.menus.trigger') }} <Ellipsis :size="15" /> </AppButton>
        </DropdownMenu>
        <!-- @bodyshell-example-end -->
      </div>
      <!-- @bodyshell-example context-menu -->
      <ContextMenu :items="menuItems" @select="onMenu">
        <div class="overlays__zone" tabindex="0">
          {{ t('gallery.overlays.menus.zone') }}
        </div>
      </ContextMenu>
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
        <KbdKey>Ctrl</KbdKey>
        <KbdKey>K</KbdKey>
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
