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
  import { currentLanguage, formatNumber, formatPercent, t } from '@/i18n/index.svelte'
  import GallerySection from './GallerySection.svelte'

  let progress = $state(64)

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

  /** The badge of each sync state. */
  const VARIANTS = { synced: 'success', pending: 'warning', failed: 'danger' } as const

  const columns: TableColumn<FileRow>[] = $derived([
    { key: 'name', label: t('gallery.display.table.columns.name'), sortable: true },
    { key: 'kind', label: t('gallery.display.table.columns.kind'), width: '120px', sortable: true },
    {
      key: 'state',
      label: t('gallery.display.table.columns.state'),
      width: '130px',
      sortable: true,
      sortValue: (row) => t(`gallery.display.table.states.${row.state}`),
    },
    {
      key: 'size',
      label: t('gallery.display.table.columns.size'),
      align: 'end',
      width: '100px',
      sortable: true,
    },
  ])
  type FileRow = {
    id: number
    name: string
    kind: string
    state: keyof typeof VARIANTS
    /** In bytes: the column sorts by the number and shows it in KB or MB. */
    size: number
    icon: LucideIcon
  }
  // The sample files, by message key: `files` below gives their names and types in the current language.
  const FILES = [
    { id: 1, name: 'mockup', kind: 'drawing', state: 'synced', size: 4_200_000, icon: Image },
    { id: 2, name: 'notes', kind: 'text', state: 'pending', size: 12_000, icon: FileText },
    { id: 3, name: 'theme', kind: 'audio', state: 'failed', size: 7_900_000, icon: Music },
    { id: 4, name: 'budget', kind: 'sheet', state: 'synced', size: 86_000, icon: FileSpreadsheet },
    { id: 5, name: 'photo10', kind: 'image', state: 'synced', size: 3_100_000, icon: Image },
    { id: 6, name: 'interview', kind: 'audio', state: 'pending', size: 52_400_000, icon: Music },
    { id: 7, name: 'roadmap', kind: 'text', state: 'synced', size: 6_000, icon: FileText },
    { id: 8, name: 'photo2', kind: 'image', state: 'failed', size: 2_800_000, icon: Image },
    { id: 9, name: 'logo', kind: 'drawing', state: 'synced', size: 9_000, icon: Image },
    {
      id: 10,
      name: 'invoices',
      kind: 'sheet',
      state: 'pending',
      size: 140_000,
      icon: FileSpreadsheet,
    },
    { id: 11, name: 'jingle', kind: 'audio', state: 'synced', size: 1_600_000, icon: Music },
    { id: 12, name: 'readme', kind: 'text', state: 'synced', size: 3_000, icon: FileText },
  ] as const
  const files: FileRow[] = $derived(
    FILES.map((file) => ({
      ...file,
      name: t(`gallery.display.table.files.${file.name}`),
      kind: t(`gallery.display.table.kinds.${file.kind}`),
    })),
  )
  let selectedFile = $state<number | null>(2)
  const selectedName = $derived(
    files.find((file) => file.id === selectedFile)?.name ?? t('gallery.display.table.none'),
  )

  function formatSize(bytes: number) {
    if (bytes < 1_000_000)
      return t('gallery.display.table.kilobytes', { value: formatNumber(Math.round(bytes / 1000)) })
    const megabytes = new Intl.NumberFormat(currentLanguage(), {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    })
    return t('gallery.display.table.megabytes', { value: megabytes.format(bytes / 1_000_000) })
  }

  const changes = $derived(
    Array.from({ length: 14 }, (_, index) =>
      t('gallery.display.scroll.change', { version: `1.${14 - index}` }),
    ),
  )
</script>

<div class="stack">
  <GallerySection title={t('gallery.display.sections.badges')} files="AppBadge" layout="row">
    <!-- @bodyshell-example badge -->
    <AppBadge>{t('gallery.display.badges.neutral')}</AppBadge>
    <AppBadge variant="accent">{t('gallery.display.badges.accent')}</AppBadge>
    <AppBadge variant="outline">{t('gallery.display.badges.outline')}</AppBadge>
    <AppBadge variant="success">
      <Check />
      {t('gallery.display.badges.published')}
    </AppBadge>
    <AppBadge variant="warning">{t('gallery.display.badges.draft')}</AppBadge>
    <AppBadge variant="danger">{t('gallery.display.badges.rejected')}</AppBadge>
    <!-- @bodyshell-example-end -->
  </GallerySection>

  <GallerySection title={t('gallery.display.sections.alerts')} files="AppAlert">
    <!-- @bodyshell-example alert -->
    <AppAlert title={t('gallery.display.alerts.update.title')}>
      {t('gallery.display.alerts.update.text')}
      {#snippet actions()}
        <AppButton size="sm">{t('gallery.display.alerts.restart')}</AppButton>
      {/snippet}
    </AppAlert>
    <AppAlert variant="success" title={t('gallery.display.alerts.backup.title')}>
      {t('gallery.display.alerts.backup.text')}
    </AppAlert>
    <AppAlert variant="warning" title={t('gallery.display.alerts.disk.title')}>
      {t('gallery.display.alerts.disk.text')}
    </AppAlert>
    <AppAlert variant="danger" title={t('gallery.display.alerts.offline.title')}>
      {t('gallery.display.alerts.offline.text')}
    </AppAlert>
    <!-- @bodyshell-example-end -->
  </GallerySection>

  <GallerySection title={t('gallery.display.sections.avatars')} files="AppAvatar" layout="row">
    <!-- @bodyshell-example avatar -->
    <AppAvatar src={portrait} name={t('gallery.display.avatars.camille')} size="lg" glow />
    <AppAvatar src={portrait} name={t('gallery.display.avatars.camille')} />
    <AppAvatar src={portrait} name={t('gallery.display.avatars.camille')} shape="rounded" />
    <AppAvatar name={t('gallery.display.avatars.lea')} />
    <AppAvatar name={t('gallery.display.avatars.noe')} size="sm" />
    <AppAvatar size="sm" />
    <AppAvatar name={t('gallery.display.avatars.ines')} size="xs" />
    <!-- @bodyshell-example-end -->
    <p class="gallery-note">{t('gallery.display.avatars.halo')}</p>
  </GallerySection>

  <GallerySection
    title={t('gallery.display.sections.waiting')}
    files="ProgressBar · AppSpinner · SkeletonBlock"
  >
    <div class="setting-row">
      <span class="setting-row__label">
        {t('gallery.display.waiting.progress', { value: formatPercent(progress / 100) })}
      </span>
      <SliderControl
        bind:value={progress}
        min={0}
        max={100}
        step={1}
        label={t('gallery.display.waiting.progressLabel')}
      />
    </div>
    <!-- @bodyshell-example progress-bar -->
    <ProgressBar value={progress} label={t('gallery.display.waiting.progressLabel')} />
    <ProgressBar value={null} label={t('gallery.display.waiting.unknown')} />
    <!-- @bodyshell-example-end -->
    <div class="gallery-row">
      <!-- @bodyshell-example spinner -->
      <AppSpinner />
      <AppSpinner size={22} label={t('gallery.display.waiting.sending')} />
      <AppButton disabled>
        <AppSpinner size={15} />
        {t('gallery.display.waiting.sendingButton')}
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

  <GallerySection title={t('gallery.display.sections.keys')} files="KbdKey · AppSeparator">
    <div class="gallery-row">
      <span class="gallery-note">{t('gallery.display.keys.palette')}</span>
      <!-- @bodyshell-example kbd-key -->
      <KbdKey>Ctrl</KbdKey>
      <KbdKey>K</KbdKey>
      <!-- @bodyshell-example-end -->
      <AppSeparator orientation="vertical" />
      <span class="gallery-note">{t('gallery.display.keys.save')}</span>
      <KbdKey>Ctrl</KbdKey>
      <KbdKey>S</KbdKey>
    </div>
    <!-- @bodyshell-example separator -->
    <AppSeparator />
    <AppSeparator label={t('gallery.display.keys.or')} />
    <!-- @bodyshell-example-end -->
  </GallerySection>

  <GallerySection title={t('gallery.display.sections.table')} files="DataTable">
    <!-- @bodyshell-example data-table -->
    <DataTable
      {columns}
      rows={files}
      rowKey="id"
      caption={t('gallery.display.table.caption')}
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
          <AppBadge variant={VARIANTS[row.state]}>
            {t(`gallery.display.table.states.${row.state}`)}
          </AppBadge>
        {:else if key === 'size'}
          {formatSize(row.size)}
        {:else}
          {value}
        {/if}
      {/snippet}
    </DataTable>
    <!-- @bodyshell-example-end -->
    <p class="gallery-note">{t('gallery.display.table.selected', { name: selectedName })}</p>
  </GallerySection>

  <GallerySection title={t('gallery.display.sections.cards')} files="AppCard" layout="grid">
    <!-- @bodyshell-example card -->
    <AppCard
      title={t('gallery.display.cards.storage.title')}
      description={t('gallery.display.cards.storage.description')}
      icon={HardDrive}
    >
      {#snippet extra()}
        <AppBadge variant="warning">{formatPercent(0.62)}</AppBadge>
      {/snippet}
      <ProgressBar value={62} label={t('gallery.display.cards.storage.label')} />
      {#snippet actions()}
        <AppButton variant="ghost">{t('gallery.display.cards.details')}</AppButton>
        <AppButton variant="primary">{t('gallery.display.cards.free')}</AppButton>
      {/snippet}
    </AppCard>
    <AppCard
      title={t('gallery.display.cards.release.title')}
      description={t('gallery.display.cards.release.description')}
    >
      {t('gallery.display.cards.release.text')}
    </AppCard>
    <AppCard>{t('gallery.display.cards.plain')}</AppCard>
    <!-- @bodyshell-example-end -->
  </GallerySection>

  <GallerySection title={t('gallery.display.sections.empty')} files="EmptyState" layout="grid">
    <!-- @bodyshell-example empty-state -->
    <EmptyState
      title={t('gallery.display.empty.title')}
      description={t('gallery.display.empty.description')}
      icon={FolderOpen}
    >
      <AppButton variant="primary">
        <Plus size={15} />
        {t('gallery.display.empty.create')}
      </AppButton>
      <AppButton>{t('gallery.display.empty.open')}</AppButton>
    </EmptyState>
    <!-- @bodyshell-example-end -->
    <EmptyState title={t('gallery.display.empty.inbox')} icon={Inbox} />
  </GallerySection>

  <GallerySection title={t('gallery.display.sections.scroll')} files="ScrollArea">
    <!-- @bodyshell-example scroll-area -->
    <ScrollArea class="display__scroll" maxHeight="150px" label={t('gallery.display.scroll.label')}>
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
