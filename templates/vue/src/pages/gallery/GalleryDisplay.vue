<script setup lang="ts">
import { Check, FileText, FolderOpen, Image, Inbox, Music, Plus } from '@lucide/vue'
import { computed, ref } from 'vue'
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

const progress = ref(64)

// A panel with no size shares the room the sized ones leave.
const panelRows: ResizablePanel[] = [
  { id: 'top', min: 96 },
  { id: 'timeline', name: 'Timeline', size: 96, min: 64, max: 200, collapsible: true },
]
// Each item has an id and a label, which names its handle and what is said of its moves.
const chapters = ref<SortableItem[]>([
  { id: 'intro', label: 'Introduction' },
  { id: 'setup', label: 'Setting up' },
  { id: 'project', label: 'A first project' },
  { id: 'share', label: 'Sharing your work' },
])
const board = ref<KanbanColumn[]>([
  {
    id: 'todo',
    title: 'To do',
    items: [
      { id: 'storyboard', label: 'Draw the storyboard' },
      { id: 'voice', label: 'Record the voice' },
      { id: 'music', label: 'Pick the music' },
    ],
  },
  { id: 'doing', title: 'In progress', items: [{ id: 'script', label: 'Write the script' }] },
  { id: 'done', title: 'Done', items: [{ id: 'brief', label: 'Agree on the brief' }] },
])

const panelColumns: ResizablePanel[] = [
  { id: 'library', name: 'Library', size: 160, min: 120, max: 320, collapsible: true },
  { id: 'preview', name: 'Preview', min: 160 },
  { id: 'inspector', name: 'Inspector', size: 180, min: 140, max: 280 },
]

// A picture drawn here, so that the gallery needs no file and no network.
const portrait = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">'
  + '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">'
  + '<stop offset="0" stop-color="#f6a35c"/><stop offset=".55" stop-color="#d9508a"/><stop offset="1" stop-color="#5b6ee1"/>'
  + '</linearGradient></defs>'
  + '<rect width="96" height="96" fill="url(#g)"/>'
  + '<circle cx="48" cy="38" r="17" fill="#fff" fill-opacity=".9"/>'
  + '<path d="M14 96c2-22 16-32 34-32s32 10 34 32z" fill="#fff" fill-opacity=".9"/>'
  + '</svg>',
)}`

const columns: TableColumn[] = [
  { key: 'name', label: 'Name', sortable: true },
  { key: 'kind', label: 'Type', width: '120px', sortable: true },
  { key: 'state', label: 'Status', width: '130px' },
  { key: 'size', label: 'Size', align: 'end', width: '100px', sortable: true, sortBy: 'bytes' },
]
const files = [
  { id: 1, name: 'Mockup.fig', kind: 'Drawing', state: 'synced', size: '4.2 MB', bytes: 4_200_000, icon: Image },
  { id: 2, name: 'Meeting notes.md', kind: 'Text', state: 'pending', size: '12 KB', bytes: 12_000, icon: FileText },
  { id: 3, name: 'Theme.mp3', kind: 'Audio', state: 'failed', size: '7.9 MB', bytes: 7_900_000, icon: Music },
  { id: 4, name: 'Cover.png', kind: 'Image', state: 'synced', size: '860 KB', bytes: 860_000, icon: Image },
  { id: 5, name: 'Budget 2026.md', kind: 'Text', state: 'synced', size: '3 KB', bytes: 3_000, icon: FileText },
  { id: 6, name: 'Interview.mp3', kind: 'Audio', state: 'pending', size: '22.4 MB', bytes: 22_400_000, icon: Music },
  { id: 7, name: 'Logo.fig', kind: 'Drawing', state: 'synced', size: '1.1 MB', bytes: 1_100_000, icon: Image },
  { id: 8, name: 'Release notes.md', kind: 'Text', state: 'synced', size: '8 KB', bytes: 8_000, icon: FileText },
]
const fileSort = ref<TableSort | null>(null)
const selectedFile = ref<string | number | null>(null)
const selectedName = computed(() => files.find(file => file.id === selectedFile.value)?.name ?? 'none')
const STATES = {
  synced: { label: 'Synced', variant: 'success' },
  pending: { label: 'Pending', variant: 'warning' },
  failed: { label: 'Failed', variant: 'danger' },
} as const

const changes = Array.from({ length: 14 }, (_, index) => `Version 1.${14 - index}: fixes and tweaks.`)
</script>

<template>
  <div class="stack">
    <GallerySection title="Badges" files="AppBadge" layout="row">
      <!-- @bodyshell-example badge -->
      <AppBadge>Neutral</AppBadge>
      <AppBadge variant="accent">Accent</AppBadge>
      <AppBadge variant="outline">Outline</AppBadge>
      <AppBadge variant="success">
        <Check /> Published
      </AppBadge>
      <AppBadge variant="warning">Draft</AppBadge>
      <AppBadge variant="danger">Rejected</AppBadge>
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection title="Alerts" files="AppAlert">
      <!-- @bodyshell-example alert -->
      <AppAlert title="Update available">
        Version 2.4 installs at the next start.
        <template #actions>
          <AppButton size="sm">Restart</AppButton>
        </template>
      </AppAlert>
      <AppAlert variant="success" title="Backup complete">
        All 128 files are safe.
      </AppAlert>
      <AppAlert variant="warning" title="Disk almost full">
        1.2 GB left on this disk.
      </AppAlert>
      <AppAlert variant="danger" title="Connection lost">
        Changes will be sent when the network is back.
      </AppAlert>
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection title="Avatars" files="AppAvatar" layout="row">
      <!-- @bodyshell-example avatar -->
      <AppAvatar :src="portrait" name="Camille Durand" size="lg" glow />
      <AppAvatar :src="portrait" name="Camille Durand" />
      <AppAvatar :src="portrait" name="Camille Durand" shape="rounded" />
      <AppAvatar name="Léa Martin" />
      <AppAvatar name="Noé" size="sm" />
      <AppAvatar size="sm" />
      <AppAvatar name="Inès Roy" size="xs" />
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">The first one has a halo: a blurred, saturated copy of the image.</p>
    </GallerySection>

    <GallerySection title="Waiting" files="ProgressBar · AppSpinner · SkeletonBlock">
      <div class="setting-row">
        <span class="setting-row__label">Progress: {{ progress }}%</span>
        <SliderControl v-model="progress" :min="0" :max="100" :step="1" label="Progress" />
      </div>
      <!-- @bodyshell-example progress-bar -->
      <ProgressBar :model-value="progress" label="Progress" />
      <ProgressBar :model-value="null" label="Unknown duration" />
      <!-- @bodyshell-example-end -->
      <!-- @bodyshell-example spinner -->
      <div class="gallery-row">
        <AppSpinner />
        <AppSpinner :size="22" label="Sending" />
        <AppButton disabled>
          <AppSpinner :size="15" /> Sending…
        </AppButton>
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

    <GallerySection title="Cards" files="AppCard" layout="grid">
      <!-- @bodyshell-example card -->
      <AppCard title="Spring campaign" description="Edited two hours ago" :icon="FolderOpen">
        Twelve files, three of them waiting for a review.
        <template #actions>
          <AppButton variant="ghost">Share</AppButton>
          <AppButton variant="primary">Open</AppButton>
        </template>
      </AppCard>
      <AppCard title="Storage">
        <template #aside>
          <AppBadge variant="warning">82%</AppBadge>
        </template>
        <ProgressBar :model-value="82" label="Storage used" />
        <p class="gallery-note display__card-note">8.2 GB of 10 GB used.</p>
      </AppCard>
      <AppCard>
        A card can hold its content alone, without a title or actions.
      </AppCard>
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection title="Keys and separators" files="KbdKey · AppSeparator">
      <!-- @bodyshell-example kbd-key -->
      <div class="gallery-row">
        <span class="gallery-note">Command palette</span>
        <KbdKey>Ctrl</KbdKey>
        <KbdKey>K</KbdKey>
        <AppSeparator orientation="vertical" />
        <span class="gallery-note">Save</span>
        <KbdKey>Ctrl</KbdKey>
        <KbdKey>S</KbdKey>
      </div>
      <!-- @bodyshell-example-end -->
      <!-- @bodyshell-example separator -->
      <AppSeparator />
      <AppSeparator label="or" />
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection title="Table" files="DataTable">
      <!-- @bodyshell-example data-table -->
      <DataTable
        v-model:sort="fileSort"
        v-model:selected="selectedFile"
        :columns="columns"
        :rows="files"
        row-key="id"
        max-height="230px"
        selectable
        caption="Eight files, one of them failed. The header stays while the rows scroll."
      >
        <template #cell-name="{ row }">
          <span class="display__file">
            <component :is="row.icon" :size="15" aria-hidden="true" />
            {{ row.name }}
          </span>
        </template>
        <template #cell-state="{ row }">
          <AppBadge :variant="STATES[row.state as keyof typeof STATES].variant">
            {{ STATES[row.state as keyof typeof STATES].label }}
          </AppBadge>
        </template>
      </DataTable>
      <p class="gallery-note">
        Selected: {{ selectedName }}. Click a row or use the arrows, Home and End; a column header sorts.
      </p>
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection title="Empty state" files="EmptyState" layout="grid">
      <!-- @bodyshell-example empty-state -->
      <EmptyState
        title="No projects"
        description="Projects you create or open show up here."
        :icon="FolderOpen"
      >
        <AppButton variant="primary">
          <Plus :size="15" /> New project
        </AppButton>
        <AppButton>Open…</AppButton>
      </EmptyState>
      <EmptyState title="Empty box" :icon="Inbox" />
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection title="Scroll area" files="ScrollArea">
      <!-- @bodyshell-example scroll-area -->
      <ScrollArea class="display__scroll" max-height="150px" label="Version history">
        <ul class="display__changes">
          <li v-for="change in changes" :key="change">{{ change }}</li>
        </ul>
      </ScrollArea>
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection title="Panels" files="ResizablePanels">
      <!-- @bodyshell-example resizable-panels -->
      <!-- Each panel shows the slot named after its id; a group in a panel splits it the other way. -->
      <ResizablePanels class="display__panels" direction="vertical" :panels="panelRows" :storage-key="`${PANELS_KEY}.gallery`">
        <template #top>
          <ResizablePanels class="display__columns" :panels="panelColumns" :storage-key="`${PANELS_KEY}.gallery.top`">
            <template #library>
              <p class="display__pane">Library</p>
            </template>
            <template #preview>
              <p class="display__pane">Preview</p>
            </template>
            <template #inspector>
              <p class="display__pane">Inspector</p>
            </template>
          </ResizablePanels>
        </template>
        <template #timeline>
          <p class="display__pane">Timeline</p>
        </template>
      </ResizablePanels>
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection title="Ordering" files="SortableList · KanbanBoard">
      <!-- @bodyshell-example sortable-list -->
      <SortableList v-model:items="chapters" class="display__chapters" label="Chapters" />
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
