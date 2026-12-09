<script setup lang="ts">
import { Check, FileText, FolderOpen, Image, Inbox, Music, Plus } from '@lucide/vue'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppAlert from '@/components/ui/AppAlert.vue'
import AppAvatar from '@/components/ui/AppAvatar.vue'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppSeparator from '@/components/ui/AppSeparator.vue'
import AppSpinner from '@/components/ui/AppSpinner.vue'
import DataTable, { type TableColumn, type TableSort } from '@/components/ui/DataTable.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import KanbanBoard, { type KanbanColumn } from '@/components/ui/KanbanBoard.vue'
import KbdKey from '@/components/ui/KbdKey.vue'
import ProgressBar from '@/components/ui/ProgressBar.vue'
import ResizablePanels, { type ResizablePanel } from '@/components/ui/ResizablePanels.vue'
import ScrollArea from '@/components/ui/ScrollArea.vue'
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue'
import SliderControl from '@/components/ui/SliderControl.vue'
import SortableList from '@/components/ui/SortableList.vue'
import type { SortableItem } from '@/components/ui/shared/use-sortable'
import { PANELS_KEY } from '@/appearance/defaults'
import GallerySection from './GallerySection.vue'

const { t, n } = useI18n()

const progress = ref(64)

// A panel with no size shares the room the sized ones leave.
const panelRows = computed<ResizablePanel[]>(() => [
  { id: 'top', min: 96 },
  { id: 'timeline', name: t('gallery.display.panels.timeline'), size: 96, min: 64, max: 200, collapsible: true },
])
// Each item has an id and a label, which names its handle and what is said of its moves. The order is
// kept as ids, so that the labels follow the language.
const chapterOrder = ref(['intro', 'setup', 'project', 'share'])
const chapters = computed<SortableItem[]>({
  get: () => chapterOrder.value.map((id) => ({ id, label: t(`gallery.display.ordering.chapterItems.${id}`) })),
  set: (items) => {
    chapterOrder.value = items.map((item) => item.id)
  },
})
const boardOrder = ref([
  { id: 'todo', items: ['storyboard', 'voice', 'music'] },
  { id: 'doing', items: ['script'] },
  { id: 'done', items: ['brief'] },
])
const board = computed<KanbanColumn[]>({
  get: () =>
    boardOrder.value.map((column) => ({
      id: column.id,
      title: t(`gallery.display.ordering.columns.${column.id}`),
      items: column.items.map((id) => ({ id, label: t(`gallery.display.ordering.cards.${id}`) })),
    })),
  set: (columns) => {
    boardOrder.value = columns.map((column) => ({ id: column.id, items: column.items.map((item) => item.id) }))
  },
})

const panelColumns = computed<ResizablePanel[]>(() => [
  { id: 'library', name: t('gallery.display.panels.library'), size: 160, min: 120, max: 320, collapsible: true },
  { id: 'preview', name: t('gallery.display.panels.preview'), min: 160 },
  { id: 'inspector', name: t('gallery.display.panels.inspector'), size: 180, min: 140, max: 280 },
])

// A picture drawn here, so that the gallery needs no file and no network.
const portrait = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">' +
    '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0" stop-color="#f6a35c"/><stop offset=".55" stop-color="#d9508a"/><stop offset="1" stop-color="#5b6ee1"/>' +
    '</linearGradient></defs>' +
    '<rect width="96" height="96" fill="url(#g)"/>' +
    '<circle cx="48" cy="38" r="17" fill="#fff" fill-opacity=".9"/>' +
    '<path d="M14 96c2-22 16-32 34-32s32 10 34 32z" fill="#fff" fill-opacity=".9"/>' +
    '</svg>',
)}`

const columns = computed<TableColumn[]>(() => [
  { key: 'name', label: t('gallery.display.table.columns.name'), sortable: true },
  { key: 'kind', label: t('gallery.display.table.columns.kind'), width: '120px', sortable: true },
  { key: 'state', label: t('gallery.display.table.columns.state'), width: '130px' },
  {
    key: 'size',
    label: t('gallery.display.table.columns.size'),
    align: 'end',
    width: '100px',
    sortable: true,
    sortBy: 'bytes',
  },
])
const FILES = [
  { id: 1, file: 'mockup', kind: 'drawing', state: 'synced', bytes: 4_200_000, icon: Image },
  { id: 2, file: 'notes', kind: 'text', state: 'pending', bytes: 12_000, icon: FileText },
  { id: 3, file: 'theme', kind: 'audio', state: 'failed', bytes: 7_900_000, icon: Music },
  { id: 4, file: 'cover', kind: 'image', state: 'synced', bytes: 860_000, icon: Image },
  { id: 5, file: 'budget', kind: 'text', state: 'synced', bytes: 3_000, icon: FileText },
  { id: 6, file: 'interview', kind: 'audio', state: 'pending', bytes: 22_400_000, icon: Music },
  { id: 7, file: 'logo', kind: 'drawing', state: 'synced', bytes: 1_100_000, icon: Image },
  { id: 8, file: 'release', kind: 'text', state: 'synced', bytes: 8_000, icon: FileText },
] as const

/** A size as the language writes it: 4.2 MB in English, 4,2 Mo in French. */
function size(bytes: number): string {
  return bytes >= 1_000_000
    ? t('gallery.display.table.megabytes', { value: n(bytes / 1_000_000) })
    : t('gallery.display.table.kilobytes', { value: n(bytes / 1_000) })
}

const files = computed(() =>
  FILES.map((row) => ({
    ...row,
    name: t(`gallery.display.table.files.${row.file}`),
    kind: t(`gallery.display.table.kinds.${row.kind}`),
    size: size(row.bytes),
  })),
)
const fileSort = ref<TableSort | null>(null)
const selectedFile = ref<string | number | null>(null)
const selectedName = computed(
  () => files.value.find((file) => file.id === selectedFile.value)?.name ?? t('gallery.display.table.none'),
)
const STATES = {
  synced: 'success',
  pending: 'warning',
  failed: 'danger',
} as const

const changes = Array.from({ length: 14 }, (_, index) => `1.${14 - index}`)
</script>

<template>
  <div class="stack">
    <GallerySection :title="t('gallery.display.sections.badges')" files="AppBadge" layout="row">
      <!-- @bodyshell-example badge -->
      <AppBadge>{{ t('gallery.display.badges.neutral') }}</AppBadge>
      <AppBadge variant="accent">{{ t('gallery.display.badges.accent') }}</AppBadge>
      <AppBadge variant="outline">{{ t('gallery.display.badges.outline') }}</AppBadge>
      <AppBadge variant="success"> <Check /> {{ t('gallery.display.badges.published') }} </AppBadge>
      <AppBadge variant="warning">{{ t('gallery.display.badges.draft') }}</AppBadge>
      <AppBadge variant="danger">{{ t('gallery.display.badges.rejected') }}</AppBadge>
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection :title="t('gallery.display.sections.alerts')" files="AppAlert">
      <!-- @bodyshell-example alert -->
      <AppAlert :title="t('gallery.display.alerts.update.title')">
        {{ t('gallery.display.alerts.update.text') }}
        <template #actions>
          <AppButton size="sm">{{ t('gallery.display.alerts.restart') }}</AppButton>
        </template>
      </AppAlert>
      <AppAlert variant="success" :title="t('gallery.display.alerts.backup.title')">
        {{ t('gallery.display.alerts.backup.text') }}
      </AppAlert>
      <AppAlert variant="warning" :title="t('gallery.display.alerts.disk.title')">
        {{ t('gallery.display.alerts.disk.text') }}
      </AppAlert>
      <AppAlert variant="danger" :title="t('gallery.display.alerts.offline.title')">
        {{ t('gallery.display.alerts.offline.text') }}
      </AppAlert>
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection :title="t('gallery.display.sections.avatars')" files="AppAvatar" layout="row">
      <!-- @bodyshell-example avatar -->
      <AppAvatar :src="portrait" :name="t('gallery.display.avatars.camille')" size="lg" glow />
      <AppAvatar :src="portrait" :name="t('gallery.display.avatars.camille')" />
      <AppAvatar :src="portrait" :name="t('gallery.display.avatars.camille')" shape="rounded" />
      <AppAvatar :name="t('gallery.display.avatars.lea')" />
      <AppAvatar :name="t('gallery.display.avatars.noe')" size="sm" />
      <AppAvatar size="sm" />
      <AppAvatar :name="t('gallery.display.avatars.ines')" size="xs" />
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">{{ t('gallery.display.avatars.halo') }}</p>
    </GallerySection>

    <GallerySection :title="t('gallery.display.sections.waiting')" files="ProgressBar · AppSpinner · SkeletonBlock">
      <div class="setting-row">
        <span class="setting-row__label">
          {{ t('gallery.display.waiting.progress', { value: n(progress / 100, 'percent') }) }}
        </span>
        <SliderControl
          v-model="progress"
          :min="0"
          :max="100"
          :step="1"
          :label="t('gallery.display.waiting.progressLabel')"
        />
      </div>
      <!-- @bodyshell-example progress-bar -->
      <ProgressBar :model-value="progress" :label="t('gallery.display.waiting.progressLabel')" />
      <ProgressBar :model-value="null" :label="t('gallery.display.waiting.unknown')" />
      <!-- @bodyshell-example-end -->
      <!-- @bodyshell-example spinner -->
      <div class="gallery-row">
        <AppSpinner />
        <AppSpinner :size="22" :label="t('gallery.display.waiting.sending')" />
        <AppButton disabled> <AppSpinner :size="15" /> {{ t('gallery.display.waiting.sendingButton') }} </AppButton>
      </div>
      <!-- @bodyshell-example-end -->
      <!-- @bodyshell-example skeleton-block -->
      <div class="display__skeleton">
        <SkeletonBlock width="44px" height="44px" radius="50%" />
        <div class="gallery-stack display__lines">
          <SkeletonBlock width="40%" />
          <SkeletonBlock width="85%" />
        </div>
      </div>
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection :title="t('gallery.display.sections.cards')" files="AppCard" layout="grid">
      <!-- @bodyshell-example card -->
      <AppCard
        :title="t('gallery.display.cards.campaign.title')"
        :description="t('gallery.display.cards.campaign.description')"
        :icon="FolderOpen"
      >
        {{ t('gallery.display.cards.campaign.text') }}
        <template #actions>
          <AppButton variant="ghost">{{ t('gallery.display.cards.share') }}</AppButton>
          <AppButton variant="primary">{{ t('gallery.display.cards.open') }}</AppButton>
        </template>
      </AppCard>
      <AppCard :title="t('gallery.display.cards.storage.title')">
        <template #aside>
          <AppBadge variant="warning">{{ n(0.82, 'percent') }}</AppBadge>
        </template>
        <ProgressBar :model-value="82" :label="t('gallery.display.cards.storage.label')" />
        <p class="gallery-note display__card-note">{{ t('gallery.display.cards.storage.used') }}</p>
      </AppCard>
      <AppCard>
        {{ t('gallery.display.cards.plain') }}
      </AppCard>
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection :title="t('gallery.display.sections.keys')" files="KbdKey · AppSeparator">
      <!-- @bodyshell-example kbd-key -->
      <div class="gallery-row">
        <span class="gallery-note">{{ t('gallery.display.keys.palette') }}</span>
        <KbdKey>Ctrl</KbdKey>
        <KbdKey>K</KbdKey>
        <AppSeparator orientation="vertical" />
        <span class="gallery-note">{{ t('gallery.display.keys.save') }}</span>
        <KbdKey>Ctrl</KbdKey>
        <KbdKey>S</KbdKey>
      </div>
      <!-- @bodyshell-example-end -->
      <!-- @bodyshell-example separator -->
      <AppSeparator />
      <AppSeparator :label="t('gallery.display.keys.or')" />
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection :title="t('gallery.display.sections.table')" files="DataTable">
      <!-- @bodyshell-example data-table -->
      <DataTable
        v-model:sort="fileSort"
        v-model:selected="selectedFile"
        :columns="columns"
        :rows="files"
        row-key="id"
        max-height="230px"
        selectable
        :caption="t('gallery.display.table.caption')"
      >
        <template #cell-name="{ row }">
          <span class="display__file">
            <component :is="row.icon" :size="15" aria-hidden="true" />
            {{ row.name }}
          </span>
        </template>
        <template #cell-state="{ row }">
          <AppBadge :variant="STATES[row.state as keyof typeof STATES]">
            {{ t(`gallery.display.table.states.${row.state}`) }}
          </AppBadge>
        </template>
      </DataTable>
      <p class="gallery-note">
        {{ t('gallery.display.table.selected', { name: selectedName }) }}
      </p>
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection :title="t('gallery.display.sections.empty')" files="EmptyState" layout="grid">
      <!-- @bodyshell-example empty-state -->
      <EmptyState
        :title="t('gallery.display.empty.title')"
        :description="t('gallery.display.empty.description')"
        :icon="FolderOpen"
      >
        <AppButton variant="primary"> <Plus :size="15" /> {{ t('gallery.display.empty.create') }} </AppButton>
        <AppButton>{{ t('gallery.display.empty.open') }}</AppButton>
      </EmptyState>
      <EmptyState :title="t('gallery.display.empty.inbox')" :icon="Inbox" />
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection :title="t('gallery.display.sections.scroll')" files="ScrollArea">
      <!-- @bodyshell-example scroll-area -->
      <ScrollArea class="display__scroll" max-height="150px" :label="t('gallery.display.scroll.label')">
        <ul class="display__changes">
          <li v-for="version in changes" :key="version">{{ t('gallery.display.scroll.change', { version }) }}</li>
        </ul>
      </ScrollArea>
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection :title="t('gallery.display.sections.panels')" files="ResizablePanels">
      <!-- @bodyshell-example resizable-panels -->
      <!-- Each panel shows the slot named after its id; a group in a panel splits it the other way. -->
      <ResizablePanels
        class="display__panels"
        direction="vertical"
        :panels="panelRows"
        :storage-key="`${PANELS_KEY}.gallery`"
      >
        <template #top>
          <ResizablePanels class="display__columns" :panels="panelColumns" :storage-key="`${PANELS_KEY}.gallery.top`">
            <template #library>
              <p class="display__pane">{{ t('gallery.display.panels.library') }}</p>
            </template>
            <template #preview>
              <p class="display__pane">{{ t('gallery.display.panels.preview') }}</p>
            </template>
            <template #inspector>
              <p class="display__pane">{{ t('gallery.display.panels.inspector') }}</p>
            </template>
          </ResizablePanels>
        </template>
        <template #timeline>
          <p class="display__pane">{{ t('gallery.display.panels.timeline') }}</p>
        </template>
      </ResizablePanels>
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection :title="t('gallery.display.sections.ordering')" files="SortableList · KanbanBoard">
      <!-- @bodyshell-example sortable-list -->
      <SortableList
        v-model:items="chapters"
        class="display__chapters"
        :label="t('gallery.display.ordering.chapters')"
      />
      <!-- @bodyshell-example-end -->
      <!-- @bodyshell-example kanban-board -->
      <KanbanBoard v-model:columns="board" />
      <!-- @bodyshell-example-end -->
    </GallerySection>
  </div>
</template>

<style scoped>
.display__skeleton {
  display: flex;
  align-items: center;
  gap: 12px;
}

.display__lines {
  flex: 1;
  gap: 8px;
}

.display__card-note {
  margin-top: 8px;
}

.display__file {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.display__file svg {
  flex: 0 0 auto;
  color: hsl(var(--icon));
}

.display__scroll {
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius);
}

.display__panels {
  height: 288px;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius);
}

.display__columns {
  height: 100%;
}

.display__chapters {
  max-width: 384px;
}

.display__pane {
  display: grid;
  height: 100%;
  margin: 0;
  padding: 8px;
  color: hsl(var(--muted));
  font-size: 0.85rem;
  place-items: center;
}

.display__changes {
  padding: 10px 14px;
  margin: 0;
  font-size: 0.88rem;
  line-height: 1.9;
  list-style: none;
}
</style>
