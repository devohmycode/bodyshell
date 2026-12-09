<script lang="ts">
  // The Controls tab of the Components page: buttons, toggle buttons, choices, radio buttons, lists and a
  // settings card.
  import {
    Bold,
    Ellipsis,
    FileText,
    Folder,
    Image,
    Italic,
    LayoutGrid,
    Music,
    Pin,
    Plus,
    Trash,
    Underline,
  } from '@lucide/svelte'
  import AppButton from '@/components/ui/AppButton.svelte'
  import AppList, { type ListItem } from '@/components/ui/AppList.svelte'
  import AppTooltip from '@/components/ui/AppTooltip.svelte'
  import CheckboxControl from '@/components/ui/CheckboxControl.svelte'
  import MenuSelect from '@/components/ui/MenuSelect.svelte'
  import RadioGroup from '@/components/ui/RadioGroup.svelte'
  import RatingControl from '@/components/ui/RatingControl.svelte'
  import SegmentedControl from '@/components/ui/SegmentedControl.svelte'
  import SettingsCard from '@/components/ui/SettingsCard.svelte'
  import SliderControl from '@/components/ui/SliderControl.svelte'
  import SwitchControl from '@/components/ui/SwitchControl.svelte'
  import ToggleButton from '@/components/ui/ToggleButton.svelte'
  import { formatPercent, t } from '@/i18n/index.svelte'
  import GallerySection from './GallerySection.svelte'

  let density = $state('comfortable')
  let layout = $state('grid')
  let volume = $state(40)
  let notifications = $state(true)
  let remember = $state(true)
  let sync = $state('wifi')
  let rating = $state(3)
  let bold = $state(true)
  let italic = $state(false)
  let underline = $state(false)
  let pinned = $state(false)

  const densityOptions = $derived([
    { value: 'compact', label: t('gallery.controls.choices.densities.compact') },
    { value: 'comfortable', label: t('gallery.controls.choices.densities.comfortable') },
    { value: 'spacious', label: t('gallery.controls.choices.densities.spacious') },
  ])
  const layoutOptions = $derived([
    { value: 'grid', label: t('gallery.controls.choices.layouts.grid') },
    { value: 'list', label: t('gallery.controls.choices.layouts.list') },
    { value: 'columns', label: t('gallery.controls.choices.layouts.columns') },
  ])
  const syncOptions = $derived([
    {
      value: 'always',
      label: t('gallery.controls.radios.options.always'),
      description: t('gallery.controls.radios.hints.always'),
    },
    { value: 'wifi', label: t('gallery.controls.radios.options.wifi') },
    {
      value: 'never',
      label: t('gallery.controls.radios.options.never'),
      description: t('gallery.controls.radios.hints.never'),
    },
  ])

  const fileItems: ListItem[] = $derived([
    { value: 'drafts', label: t('gallery.controls.lists.items.drafts'), icon: Folder },
    { value: 'mockup', label: t('gallery.controls.lists.items.mockup'), icon: Image },
    { value: 'notes', label: t('gallery.controls.lists.items.notes'), icon: FileText },
    {
      value: 'archive',
      label: t('gallery.controls.lists.items.archive'),
      icon: Folder,
      disabled: true,
    },
    { value: 'theme', label: t('gallery.controls.lists.items.theme'), icon: Music },
    { value: 'budget', label: t('gallery.controls.lists.items.budget'), icon: FileText },
    { value: 'photos', label: t('gallery.controls.lists.items.photos'), icon: Folder },
  ])
  const LANGUAGES = ['en', 'fr', 'de', 'it', 'es'] as const
  const languageItems: ListItem[] = $derived(
    LANGUAGES.map((value) => ({
      value,
      label: t(`gallery.languages.${value}`),
      description: t(`gallery.controls.lists.countries.${value}`),
    })),
  )
  let chosenFile = $state(['notes'])
  let languages = $state(['en', 'fr'])
  let opened = $state('')
</script>

<div class="stack">
  <GallerySection title={t('gallery.controls.sections.buttons')} files="AppButton" layout="row">
    <!-- @bodyshell-example button -->
    <AppButton variant="primary">
      <Plus size={15} />
      {t('gallery.controls.buttons.new')}
    </AppButton>
    <AppButton>{t('gallery.controls.buttons.outline')}</AppButton>
    <AppButton variant="ghost">{t('gallery.controls.buttons.subtle')}</AppButton>
    <AppButton variant="danger">
      <Trash size={15} />
      {t('gallery.controls.buttons.delete')}
    </AppButton>
    <AppButton size="sm">{t('gallery.controls.buttons.small')}</AppButton>
    <AppButton disabled>{t('gallery.controls.buttons.disabled')}</AppButton>
    <!-- @bodyshell-example-end -->
    <AppTooltip text={t('gallery.controls.buttons.more')}>
      {#snippet trigger(props)}
        <AppButton {...props} size="icon" aria-label={t('gallery.controls.buttons.more')}>
          <Ellipsis size={16} />
        </AppButton>
      {/snippet}
    </AppTooltip>
  </GallerySection>

  <GallerySection title={t('gallery.controls.sections.toggles')} files="ToggleButton" layout="row">
    <!-- @bodyshell-example toggle-button -->
    <ToggleButton bind:checked={bold} size="icon" label={t('gallery.controls.toggles.bold')}>
      <Bold size={16} />
    </ToggleButton>
    <ToggleButton bind:checked={italic} size="icon" label={t('gallery.controls.toggles.italic')}>
      <Italic size={16} />
    </ToggleButton>
    <ToggleButton
      bind:checked={underline}
      size="icon"
      label={t('gallery.controls.toggles.underline')}
    >
      <Underline size={16} />
    </ToggleButton>
    <ToggleButton bind:checked={pinned}>
      <Pin size={15} />
      {t('gallery.controls.toggles.pin')}
    </ToggleButton>
    <!-- @bodyshell-example-end -->
  </GallerySection>

  <GallerySection title={t('gallery.controls.sections.choices')}>
    <div class="setting-row">
      <span class="setting-row__label">{t('gallery.controls.choices.dropdown')}</span>
      <!-- @bodyshell-example menu-select -->
      <MenuSelect
        bind:value={density}
        options={densityOptions}
        label={t('gallery.controls.choices.density')}
      />
      <!-- @bodyshell-example-end -->
    </div>
    <div class="setting-row">
      <span class="setting-row__label">{t('gallery.controls.choices.segmented')}</span>
      <!-- @bodyshell-example segmented-control -->
      <SegmentedControl
        bind:value={layout}
        options={layoutOptions}
        label={t('gallery.controls.choices.layout')}
      />
      <!-- @bodyshell-example-end -->
    </div>
    <div class="setting-row">
      <span class="setting-row__label">
        {t('gallery.controls.choices.slider', { value: formatPercent(volume / 100) })}
      </span>
      <!-- @bodyshell-example slider-control -->
      <SliderControl
        bind:value={volume}
        min={0}
        max={100}
        step={1}
        label={t('gallery.controls.choices.volume')}
      />
      <!-- @bodyshell-example-end -->
    </div>
    <div class="setting-row">
      <span class="setting-row__label">{t('gallery.controls.choices.switch')}</span>
      <!-- @bodyshell-example switch-control -->
      <SwitchControl
        bind:checked={notifications}
        label={t('gallery.controls.choices.notifications')}
      />
      <!-- @bodyshell-example-end -->
    </div>
    <div class="setting-row">
      <span class="setting-row__label">{t('gallery.controls.choices.checkbox')}</span>
      <!-- @bodyshell-example checkbox-control -->
      <CheckboxControl bind:checked={remember} label={t('gallery.controls.choices.remember')} />
      <!-- @bodyshell-example-end -->
    </div>
    <div class="setting-row">
      <span class="setting-row__label"
        >{t('gallery.controls.choices.rating', { value: rating, max: 5 })}</span
      >
      <!-- @bodyshell-example rating-control -->
      <RatingControl
        bind:value={rating}
        label={t('gallery.controls.choices.ratingLabel')}
        clearable
      />
      <!-- @bodyshell-example-end -->
    </div>
  </GallerySection>

  <GallerySection title={t('gallery.controls.sections.radios')} files="RadioGroup">
    <!-- @bodyshell-example radio-group -->
    <RadioGroup
      bind:value={sync}
      options={syncOptions}
      label={t('gallery.controls.radios.label')}
    />
    <!-- @bodyshell-example-end -->
  </GallerySection>

  <GallerySection title={t('gallery.controls.sections.lists')} files="AppList" layout="grid">
    <!-- @bodyshell-example list -->
    <div class="gallery-column">
      <span class="gallery-note">{t('gallery.controls.lists.single')}</span>
      <AppList
        bind:value={chosenFile}
        items={fileItems}
        label={t('gallery.controls.lists.files')}
        maxHeight="190px"
        onopen={(item) => (opened = item.value)}
      />
      <span class="gallery-note" aria-live="polite">
        {opened
          ? t('gallery.controls.lists.opened', {
              name: fileItems.find((item) => item.value === opened)?.label ?? opened,
            })
          : t('gallery.controls.lists.nothingOpened')}
      </span>
    </div>
    <div class="gallery-column">
      <span class="gallery-note"
        >{t('gallery.controls.lists.several', { n: languages.length })}</span
      >
      <AppList
        bind:value={languages}
        items={languageItems}
        label={t('gallery.controls.lists.languages')}
        multiple
      />
    </div>
    <div class="gallery-column">
      <span class="gallery-note">{t('gallery.controls.lists.disabledEmpty')}</span>
      <AppList
        value={['fr']}
        items={languageItems.slice(0, 2)}
        label={t('gallery.controls.lists.languagesDisabled')}
        disabled
      />
      <AppList items={[]} label={t('gallery.controls.lists.recent')} />
    </div>
    <!-- @bodyshell-example-end -->
  </GallerySection>

  <!-- @bodyshell-example settings-card -->
  <SettingsCard title={t('gallery.controls.settingsCard.title')} icon={LayoutGrid}>
    {#snippet actions()}
      <SwitchControl
        bind:checked={notifications}
        label={t('gallery.controls.settingsCard.turnOn')}
      />
    {/snippet}
    <div class="setting-row">
      <span class="setting-row__label">{t('gallery.controls.settingsCard.row')}</span>
      <MenuSelect
        bind:value={density}
        options={densityOptions}
        label={t('gallery.controls.choices.density')}
      />
    </div>
  </SettingsCard>
  <!-- @bodyshell-example-end -->
</div>
