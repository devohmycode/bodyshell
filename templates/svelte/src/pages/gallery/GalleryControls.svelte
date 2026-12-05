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

  const densityOptions = [
    { value: 'compact', label: 'Compact' },
    { value: 'comfortable', label: 'Comfortable' },
    { value: 'spacious', label: 'Spacious' },
  ]
  const layoutOptions = [
    { value: 'grid', label: 'Grid' },
    { value: 'list', label: 'List' },
    { value: 'columns', label: 'Columns' },
  ]
  const syncOptions = [
    { value: 'always', label: 'Always', description: 'Also on a metered connection.' },
    { value: 'wifi', label: 'On Wi-Fi only' },
    { value: 'never', label: 'Never', description: 'Sync is started by hand.' },
  ]

  const fileItems: ListItem[] = [
    { value: 'drafts', label: 'Drafts', icon: Folder },
    { value: 'mockup', label: 'Mockup.fig', icon: Image },
    { value: 'notes', label: 'Meeting notes.md', icon: FileText },
    { value: 'archive', label: 'Old archive.zip', icon: Folder, disabled: true },
    { value: 'theme', label: 'Theme.mp3', icon: Music },
    { value: 'budget', label: 'Budget.xlsx', icon: FileText },
    { value: 'photos', label: 'Photos', icon: Folder },
  ]
  const languageItems: ListItem[] = [
    { value: 'en', label: 'English', description: 'United Kingdom' },
    { value: 'fr', label: 'French', description: 'France' },
    { value: 'de', label: 'German', description: 'Germany' },
    { value: 'it', label: 'Italian', description: 'Italy' },
    { value: 'es', label: 'Spanish', description: 'Spain' },
  ]
  let chosenFile = $state(['notes'])
  let languages = $state(['en', 'fr'])
  let opened = $state('')
</script>

<div class="stack">
  <GallerySection title="Buttons" files="AppButton" layout="row">
    <!-- @bodyshell-example button -->
    <AppButton variant="primary">
      <Plus size={15} /> New
    </AppButton>
    <AppButton>Outline</AppButton>
    <AppButton variant="ghost">Subtle</AppButton>
    <AppButton variant="danger">
      <Trash size={15} /> Delete
    </AppButton>
    <AppButton size="sm">Small</AppButton>
    <AppButton disabled>Disabled</AppButton>
    <!-- @bodyshell-example-end -->
    <AppTooltip text="More actions">
      {#snippet trigger(props)}
        <AppButton {...props} size="icon" aria-label="More actions">
          <Ellipsis size={16} />
        </AppButton>
      {/snippet}
    </AppTooltip>
  </GallerySection>

  <GallerySection title="Toggle buttons" files="ToggleButton" layout="row">
    <!-- @bodyshell-example toggle-button -->
    <ToggleButton bind:checked={bold} size="icon" label="Bold">
      <Bold size={16} />
    </ToggleButton>
    <ToggleButton bind:checked={italic} size="icon" label="Italic">
      <Italic size={16} />
    </ToggleButton>
    <ToggleButton bind:checked={underline} size="icon" label="Underline">
      <Underline size={16} />
    </ToggleButton>
    <ToggleButton bind:checked={pinned}>
      <Pin size={15} /> Pin
    </ToggleButton>
    <!-- @bodyshell-example-end -->
  </GallerySection>

  <GallerySection title="Choices">
    <div class="setting-row">
      <span class="setting-row__label">Dropdown list</span>
      <!-- @bodyshell-example menu-select -->
      <MenuSelect bind:value={density} options={densityOptions} label="Density" />
      <!-- @bodyshell-example-end -->
    </div>
    <div class="setting-row">
      <span class="setting-row__label">Segmented control</span>
      <!-- @bodyshell-example segmented-control -->
      <SegmentedControl bind:value={layout} options={layoutOptions} label="Layout" />
      <!-- @bodyshell-example-end -->
    </div>
    <div class="setting-row">
      <span class="setting-row__label">Slider: {volume}%</span>
      <!-- @bodyshell-example slider-control -->
      <SliderControl bind:value={volume} min={0} max={100} step={1} label="Volume" />
      <!-- @bodyshell-example-end -->
    </div>
    <div class="setting-row">
      <span class="setting-row__label">Switch</span>
      <!-- @bodyshell-example switch-control -->
      <SwitchControl bind:checked={notifications} label="Notifications" />
      <!-- @bodyshell-example-end -->
    </div>
    <div class="setting-row">
      <span class="setting-row__label">Checkbox</span>
      <!-- @bodyshell-example checkbox-control -->
      <CheckboxControl bind:checked={remember} label="Remember this choice" />
      <!-- @bodyshell-example-end -->
    </div>
    <div class="setting-row">
      <span class="setting-row__label">Rating: {rating} of 5</span>
      <!-- @bodyshell-example rating-control -->
      <RatingControl bind:value={rating} label="Rating" clearable />
      <!-- @bodyshell-example-end -->
    </div>
  </GallerySection>

  <GallerySection title="Radio buttons" files="RadioGroup">
    <!-- @bodyshell-example radio-group -->
    <RadioGroup bind:value={sync} options={syncOptions} label="Sync" />
    <!-- @bodyshell-example-end -->
  </GallerySection>

  <GallerySection title="Lists" files="AppList" layout="grid">
    <!-- @bodyshell-example list -->
    <div class="gallery-column">
      <span class="gallery-note">One item, opened with Enter or a double click</span>
      <AppList
        bind:value={chosenFile}
        items={fileItems}
        label="Files"
        maxHeight="190px"
        onopen={item => (opened = item.label)}
      />
      <span class="gallery-note" aria-live="polite">{opened ? `Opened: ${opened}` : 'Nothing opened yet'}</span>
    </div>
    <div class="gallery-column">
      <span class="gallery-note">Several items: {languages.length} selected</span>
      <AppList bind:value={languages} items={languageItems} label="Languages" multiple />
    </div>
    <div class="gallery-column">
      <span class="gallery-note">Disabled, and empty</span>
      <AppList value={['fr']} items={languageItems.slice(0, 2)} label="Languages (disabled)" disabled />
      <AppList items={[]} label="Recent files" />
    </div>
    <!-- @bodyshell-example-end -->
  </GallerySection>

  <!-- @bodyshell-example settings-card -->
  <SettingsCard title="Settings card" icon={LayoutGrid}>
    {#snippet actions()}
      <SwitchControl bind:checked={notifications} label="Turn on" />
    {/snippet}
    <div class="setting-row">
      <span class="setting-row__label">A settings row, as in Settings</span>
      <MenuSelect bind:value={density} options={densityOptions} label="Density" />
    </div>
  </SettingsCard>
  <!-- @bodyshell-example-end -->
</div>
