<script lang="ts">
  // The Display family of the Components page: badges, alerts, avatars, waiting states, keys and separators,
  // a table, cards, empty states and a scroll area.
  import {
    Check,
    FileSpreadsheet,
    FileText,
    FolderOpen,
    HardDrive,
    Image,
    Inbox,
    Music,
    Plus,
    type LucideIcon,
  } from '@lucide/svelte'
  import AppAlert from '@/components/ui/AppAlert.svelte'
  import AppAvatar from '@/components/ui/AppAvatar.svelte'
  import AppBadge from '@/components/ui/AppBadge.svelte'
  import AppButton from '@/components/ui/AppButton.svelte'
  import AppCard from '@/components/ui/AppCard.svelte'
  import AppSeparator from '@/components/ui/AppSeparator.svelte'
  import AppSpinner from '@/components/ui/AppSpinner.svelte'
  import DataTable, { type TableColumn } from '@/components/ui/DataTable.svelte'
  import EmptyState from '@/components/ui/EmptyState.svelte'
  import KbdKey from '@/components/ui/KbdKey.svelte'
  import ProgressBar from '@/components/ui/ProgressBar.svelte'
  import ScrollArea from '@/components/ui/ScrollArea.svelte'
  import SkeletonBlock from '@/components/ui/SkeletonBlock.svelte'
  import SliderControl from '@/components/ui/SliderControl.svelte'
  import GallerySection from './GallerySection.svelte'

  let progress = $state(64)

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

  const STATES = {
    synced: { label: 'Synced', variant: 'success' },
    pending: { label: 'Pending', variant: 'warning' },
    failed: { label: 'Failed', variant: 'danger' },
  } as const

  const columns: TableColumn<FileRow>[] = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'kind', label: 'Type', width: '120px', sortable: true },
    { key: 'state', label: 'Status', width: '130px', sortable: true, sortValue: row => STATES[row.state].label },
    { key: 'size', label: 'Size', align: 'end', width: '100px', sortable: true },
  ]
  type FileRow = {
    id: number
    name: string
    kind: string
    state: keyof typeof STATES
    /** In bytes: the column sorts by the number and shows it in KB or MB. */
    size: number
    icon: LucideIcon
  }
  const files: FileRow[] = [
    { id: 1, name: 'Mockup.fig', kind: 'Drawing', state: 'synced', size: 4_200_000, icon: Image },
    { id: 2, name: 'Meeting notes.md', kind: 'Text', state: 'pending', size: 12_000, icon: FileText },
    { id: 3, name: 'Theme.mp3', kind: 'Audio', state: 'failed', size: 7_900_000, icon: Music },
    { id: 4, name: 'Budget 2027.xlsx', kind: 'Sheet', state: 'synced', size: 86_000, icon: FileSpreadsheet },
    { id: 5, name: 'Photo 10.jpg', kind: 'Image', state: 'synced', size: 3_100_000, icon: Image },
    { id: 6, name: 'Interview.wav', kind: 'Audio', state: 'pending', size: 52_400_000, icon: Music },
    { id: 7, name: 'Roadmap.md', kind: 'Text', state: 'synced', size: 6_000, icon: FileText },
    { id: 8, name: 'Photo 2.jpg', kind: 'Image', state: 'failed', size: 2_800_000, icon: Image },
    { id: 9, name: 'Logo.svg', kind: 'Drawing', state: 'synced', size: 9_000, icon: Image },
    { id: 10, name: 'Invoices.xlsx', kind: 'Sheet', state: 'pending', size: 140_000, icon: FileSpreadsheet },
    { id: 11, name: 'Jingle.mp3', kind: 'Audio', state: 'synced', size: 1_600_000, icon: Music },
    { id: 12, name: 'Readme.md', kind: 'Text', state: 'synced', size: 3_000, icon: FileText },
  ]
  let selectedFile = $state<number | null>(2)
  const selectedName = $derived(files.find(file => file.id === selectedFile)?.name ?? 'none')

  function formatSize(bytes: number) {
    return bytes >= 1_000_000 ? `${(bytes / 1_000_000).toFixed(1)} MB` : `${Math.round(bytes / 1000)} KB`
  }

  const changes = Array.from({ length: 14 }, (_, index) => `Version 1.${14 - index}: fixes and tweaks.`)
</script>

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
      {#snippet actions()}
        <AppButton size="sm">Restart</AppButton>
      {/snippet}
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
    <AppAvatar src={portrait} name="Camille Durand" size="lg" glow />
    <AppAvatar src={portrait} name="Camille Durand" />
    <AppAvatar src={portrait} name="Camille Durand" shape="rounded" />
    <AppAvatar name="Léa Martin" />
    <AppAvatar name="Noé" size="sm" />
    <AppAvatar size="sm" />
    <AppAvatar name="Inès Roy" size="xs" />
    <!-- @bodyshell-example-end -->
    <p class="gallery-note">The first one has a halo: a blurred, saturated copy of the image.</p>
  </GallerySection>

  <GallerySection title="Waiting" files="ProgressBar · AppSpinner · SkeletonBlock">
    <div class="setting-row">
      <span class="setting-row__label">Progress: {progress}%</span>
      <SliderControl bind:value={progress} min={0} max={100} step={1} label="Progress" />
    </div>
    <!-- @bodyshell-example progress-bar -->
    <ProgressBar value={progress} label="Progress" />
    <ProgressBar value={null} label="Unknown duration" />
    <!-- @bodyshell-example-end -->
    <div class="gallery-row">
      <!-- @bodyshell-example spinner -->
      <AppSpinner />
      <AppSpinner size={22} label="Sending" />
      <AppButton disabled>
        <AppSpinner size={15} /> Sending…
      </AppButton>
      <!-- @bodyshell-example-end -->
    </div>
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

  <GallerySection title="Keys and separators" files="KbdKey · AppSeparator">
    <div class="gallery-row">
      <span class="gallery-note">Command palette</span>
      <!-- @bodyshell-example kbd-key -->
      <KbdKey>Ctrl</KbdKey>
      <KbdKey>K</KbdKey>
      <!-- @bodyshell-example-end -->
      <AppSeparator orientation="vertical" />
      <span class="gallery-note">Save</span>
      <KbdKey>Ctrl</KbdKey>
      <KbdKey>S</KbdKey>
    </div>
    <!-- @bodyshell-example separator -->
    <AppSeparator />
    <AppSeparator label="or" />
    <!-- @bodyshell-example-end -->
  </GallerySection>

  <GallerySection title="Table" files="DataTable">
    <!-- @bodyshell-example data-table -->
    <DataTable
      {columns}
      rows={files}
      rowKey="id"
      caption="Twelve files: a header sorts them, a click or the arrow keys select one."
      maxHeight="236px"
      selectable
      bind:selected={selectedFile}
    >
      {#snippet cell({ key, row, value })}
        {#if key === 'name'}
          <span class="display__file">
            <row.icon size={15} aria-hidden="true" />
            {row.name}
          </span>
        {:else if key === 'state'}
          <AppBadge variant={STATES[row.state].variant}>
            {STATES[row.state].label}
          </AppBadge>
        {:else if key === 'size'}
          {formatSize(row.size)}
        {:else}
          {value}
        {/if}
      {/snippet}
    </DataTable>
    <!-- @bodyshell-example-end -->
    <p class="gallery-note">Selected: {selectedName}</p>
  </GallerySection>

  <GallerySection title="Cards" files="AppCard" layout="grid">
    <!-- @bodyshell-example card -->
    <AppCard title="Storage" description="12.4 GB of 20 GB used" icon={HardDrive}>
      {#snippet extra()}
        <AppBadge variant="warning">62%</AppBadge>
      {/snippet}
      <ProgressBar value={62} label="Storage used" />
      {#snippet actions()}
        <AppButton variant="ghost">Details</AppButton>
        <AppButton variant="primary">Free up space</AppButton>
      {/snippet}
    </AppCard>
    <AppCard title="Release notes" description="Version 1.14">
      Fixes the sync of large folders and makes the search faster.
    </AppCard>
    <AppCard>A card without a title holds its content alone.</AppCard>
    <!-- @bodyshell-example-end -->
  </GallerySection>

  <GallerySection title="Empty state" files="EmptyState" layout="grid">
    <!-- @bodyshell-example empty-state -->
    <EmptyState
      title="No projects"
      description="Projects you create or open show up here."
      icon={FolderOpen}
    >
      <AppButton variant="primary">
        <Plus size={15} /> New project
      </AppButton>
      <AppButton>Open…</AppButton>
    </EmptyState>
    <!-- @bodyshell-example-end -->
    <EmptyState title="Empty box" icon={Inbox} />
  </GallerySection>

  <GallerySection title="Scroll area" files="ScrollArea">
    <!-- @bodyshell-example scroll-area -->
    <ScrollArea class="display__scroll" maxHeight="150px" label="Version history">
      <ul class="display__changes">
        {#each changes as change (change)}
          <li>{change}</li>
        {/each}
      </ul>
    </ScrollArea>
    <!-- @bodyshell-example-end -->
  </GallerySection>
</div>

<style>
  .display__skeleton {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .display__lines {
    flex: 1;
    gap: 8px;
  }

  .display__file {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }

  .display__file :global(svg) {
    flex: 0 0 auto;
    color: hsl(var(--icon));
  }

  /* The scroll area's root is drawn by a Bits UI component: global, under this page. */
  .stack :global(.display__scroll) {
    border: 1px solid hsl(var(--line));
    border-radius: var(--radius);
  }

  .display__changes {
    padding: 10px 14px;
    margin: 0;
    font-size: 0.88rem;
    line-height: 1.9;
    list-style: none;
  }
</style>
