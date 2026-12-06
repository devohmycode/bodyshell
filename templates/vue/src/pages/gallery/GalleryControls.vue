<script setup lang="ts">
import { Bold, Ellipsis, FileText, Film, Image, Italic, LayoutGrid, Music, Pin, Plus, Trash2, Underline } from '@lucide/vue'
import { computed, ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppList, { type ListItem } from '@/components/ui/AppList.vue'
import AppTooltip from '@/components/ui/AppTooltip.vue'
import CheckboxControl from '@/components/ui/CheckboxControl.vue'
import ColorPicker, { type ColorPreset } from '@/components/ui/ColorPicker.vue'
import MenuSelect from '@/components/ui/MenuSelect.vue'
import RadioGroup from '@/components/ui/RadioGroup.vue'
import RatingControl from '@/components/ui/RatingControl.vue'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'
import SettingsCard from '@/components/ui/SettingsCard.vue'
import SliderControl from '@/components/ui/SliderControl.vue'
import SwitchControl from '@/components/ui/SwitchControl.vue'
import ToggleButton from '@/components/ui/ToggleButton.vue'
import GallerySection from './GallerySection.vue'

const density = ref('comfortable')
const layout = ref('grid')
const volume = ref(40)
const mobileSync = ref(false)
const notifications = ref(true)
const remember = ref(true)
const formats = ref([
  { id: 'png', label: 'PNG', on: true },
  { id: 'webp', label: 'WebP', on: false },
  { id: 'avif', label: 'AVIF', on: true },
])
// Ticked when every format is, mixed when some are; ticking it sets them all.
const allFormats = computed({
  get: () => {
    const on = formats.value.filter(format => format.on).length
    return on === formats.value.length ? true : on > 0 ? 'indeterminate' : false
  },
  set: (value: boolean | 'indeterminate') => {
    for (const format of formats.value) format.on = value === true
  },
})
const sync = ref('wifi')
const rating = ref(3)
const bold = ref(true)
const italic = ref(false)
const underline = ref(false)
const pinned = ref(false)
const accent = ref('#425bdd')
const tint = ref('#1baf7a99')

const colorPresets: ColorPreset[] = [
  { value: '#425bdd', label: 'Indigo' },
  { value: '#1baf7a', label: 'Green' },
  { value: '#eda100', label: 'Yellow' },
  { value: '#eb6834', label: 'Orange' },
  { value: '#e87ba4', label: 'Pink' },
]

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
// The first letters of a label move to it: try "s" in the list of files.
const fileItems: ListItem[] = [
  { value: 'brief', label: 'Brief.md', description: 'Text · 12 KB', icon: FileText },
  { value: 'cover', label: 'Cover.png', description: 'Image · 1.8 MB', icon: Image },
  { value: 'interview', label: 'Interview.mp3', description: 'Audio · 24 MB', icon: Music },
  { value: 'mockup', label: 'Mockup.png', description: 'Image · 4.2 MB', icon: Image },
  { value: 'notes', label: 'Notes.md', description: 'Text · 3 KB', icon: FileText },
  { value: 'script', label: 'Script.md', description: 'Text · 8 KB', icon: FileText },
  { value: 'storyboard', label: 'Storyboard.png', description: 'Image · 6.5 MB', icon: Image },
  { value: 'teaser', label: 'Teaser.mp4', description: 'Video · 96 MB', icon: Film },
]
const file = ref('cover')
const opened = ref('')
const channelItems: ListItem[] = [
  { value: 'general', label: 'General' },
  { value: 'design', label: 'Design' },
  { value: 'releases', label: 'Releases' },
  { value: 'archive', label: 'Archive', description: 'Read only', disabled: true },
  { value: 'support', label: 'Support' },
]
const channels = ref(['general', 'releases'])

const syncOptions = [
  { value: 'always', label: 'Always', description: 'Also on a metered connection.' },
  { value: 'wifi', label: 'On Wi-Fi only' },
  { value: 'never', label: 'Never', description: 'Sync is started by hand.' },
]
</script>

<template>
  <div class="stack">
    <GallerySection title="Buttons" files="AppButton" layout="row">
      <AppButton variant="primary">
        <Plus :size="15" /> New
      </AppButton>
      <AppButton>Outline</AppButton>
      <AppButton variant="ghost">Subtle</AppButton>
      <AppButton variant="danger">
        <Trash2 :size="15" /> Delete
      </AppButton>
      <AppButton size="sm">Small</AppButton>
      <AppButton disabled>Disabled</AppButton>
      <!-- @bodyshell-example tooltip -->
      <AppTooltip text="More actions">
        <AppButton size="icon" aria-label="More actions">
          <Ellipsis :size="16" />
        </AppButton>
      </AppTooltip>
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection title="Toggle buttons" files="ToggleButton" layout="row">
      <!-- @bodyshell-example toggle-button -->
      <ToggleButton v-model="bold" size="icon" label="Bold">
        <Bold :size="16" />
      </ToggleButton>
      <ToggleButton v-model="italic" size="icon" label="Italic">
        <Italic :size="16" />
      </ToggleButton>
      <ToggleButton v-model="underline" size="icon" label="Underline">
        <Underline :size="16" />
      </ToggleButton>
      <ToggleButton v-model="pinned">
        <Pin :size="15" /> Pin
      </ToggleButton>
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection title="Choices">
      <!-- @bodyshell-example menu-select -->
      <div class="setting-row">
        <span class="setting-row__label">Dropdown list</span>
        <MenuSelect v-model="density" :options="densityOptions" label="Density" />
      </div>
      <!-- @bodyshell-example-end -->
      <!-- @bodyshell-example segmented-control -->
      <div class="setting-row">
        <span class="setting-row__label">Segmented control</span>
        <SegmentedControl v-model="layout" :options="layoutOptions" label="Layout" />
      </div>
      <!-- @bodyshell-example-end -->
      <!-- @bodyshell-example slider-control -->
      <div class="setting-row">
        <span class="setting-row__label">Slider: {{ volume }}%</span>
        <SliderControl v-model="volume" :min="0" :max="100" :step="1" label="Volume" />
      </div>
      <!-- @bodyshell-example-end -->
      <!-- @bodyshell-example switch-control -->
      <!-- In a label, a click on its text toggles the switch too. -->
      <label class="setting-row">
        <span class="setting-row__label">Notifications</span>
        <SwitchControl v-model="notifications" label="Notifications" />
      </label>
      <label class="setting-row">
        <span class="setting-row__label">Sync over mobile data</span>
        <SwitchControl v-model="mobileSync" label="Sync over mobile data" disabled />
      </label>
      <!-- @bodyshell-example-end -->
      <!-- @bodyshell-example checkbox-control -->
      <div class="setting-row">
        <span class="setting-row__label">Checkbox</span>
        <CheckboxControl v-model="remember" label="Remember this choice" />
      </div>
      <div class="setting-row">
        <span class="setting-row__label">Mixed while only some are ticked</span>
        <div class="controls__formats">
          <CheckboxControl v-model="allFormats" label="Every format" />
          <CheckboxControl
            v-for="format in formats"
            :key="format.id"
            v-model="format.on"
            class="controls__format"
            :label="format.label"
          />
        </div>
      </div>
      <!-- @bodyshell-example-end -->
      <!-- @bodyshell-example rating-control -->
      <div class="setting-row">
        <span class="setting-row__label">Rating: {{ rating }} of 5</span>
        <RatingControl v-model="rating" label="Rating" clearable />
      </div>
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection title="Radio buttons" files="RadioGroup">
      <!-- @bodyshell-example radio-group -->
      <RadioGroup v-model="sync" :options="syncOptions" label="Sync" />
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection title="Lists" files="AppList" layout="grid">
      <!-- @bodyshell-example list -->
      <div class="gallery-column">
        <AppList v-model="file" :items="fileItems" label="Files" max-height="188px" @open="opened = $event.label" />
        <p class="gallery-note" aria-live="polite">
          {{ opened ? `Opened ${opened}.` : 'Enter or a double click opens an item.' }}
        </p>
      </div>
      <div class="gallery-column">
        <AppList v-model="channels" :items="channelItems" label="Channels" multiple />
        <p class="gallery-note">Several at once: Space or a click adds or removes one.</p>
      </div>
      <div class="gallery-column">
        <AppList :items="[]" label="Recent files" />
      </div>
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection title="Colour picker" files="ColorPicker" layout="row">
      <!-- @bodyshell-example color-picker -->
      <ColorPicker v-model="accent" label="Accent" :presets="colorPresets" />
      <ColorPicker v-model="tint" label="Tint with opacity" alpha />
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <!-- @bodyshell-example settings-card -->
    <SettingsCard title="Settings card" :icon="LayoutGrid">
      <template #actions>
        <SwitchControl v-model="notifications" label="Turn on" />
      </template>
      <div class="setting-row">
        <span class="setting-row__label">A settings row, as in Settings</span>
        <MenuSelect v-model="density" :options="densityOptions" label="Density" />
      </div>
    </SettingsCard>
    <!-- @bodyshell-example-end -->
  </div>
</template>

<style scoped>
.controls__formats {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
}

.controls__format {
  margin-left: 28px;
}
</style>
