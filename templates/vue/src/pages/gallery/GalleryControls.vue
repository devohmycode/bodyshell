<script setup lang="ts">
import {
  Bold,
  Ellipsis,
  FileText,
  Film,
  Image,
  Italic,
  LayoutGrid,
  Music,
  Pin,
  Plus,
  Trash2,
  Underline,
} from '@lucide/vue'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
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

const { t, n } = useI18n()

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
    const on = formats.value.filter((format) => format.on).length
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

const colorPresets = computed<ColorPreset[]>(() => [
  { value: '#425bdd', label: t('gallery.controls.color.presets.indigo') },
  { value: '#1baf7a', label: t('gallery.controls.color.presets.green') },
  { value: '#eda100', label: t('gallery.controls.color.presets.yellow') },
  { value: '#eb6834', label: t('gallery.controls.color.presets.orange') },
  { value: '#e87ba4', label: t('gallery.controls.color.presets.pink') },
])

const densityOptions = computed(() => [
  { value: 'compact', label: t('gallery.controls.choices.densities.compact') },
  { value: 'comfortable', label: t('gallery.controls.choices.densities.comfortable') },
  { value: 'spacious', label: t('gallery.controls.choices.densities.spacious') },
])
const layoutOptions = computed(() => [
  { value: 'grid', label: t('gallery.controls.choices.layouts.grid') },
  { value: 'list', label: t('gallery.controls.choices.layouts.list') },
  { value: 'columns', label: t('gallery.controls.choices.layouts.columns') },
])
// The first letters of a label move to it: try "s" in the list of files.
const FILES = [
  { value: 'brief', icon: FileText },
  { value: 'cover', icon: Image },
  { value: 'interview', icon: Music },
  { value: 'mockup', icon: Image },
  { value: 'notes', icon: FileText },
  { value: 'script', icon: FileText },
  { value: 'storyboard', icon: Image },
  { value: 'teaser', icon: Film },
] as const
const fileItems = computed<ListItem[]>(() =>
  FILES.map(({ value, icon }) => ({
    value,
    label: t(`gallery.controls.lists.items.${value}.label`),
    description: t(`gallery.controls.lists.items.${value}.description`),
    icon,
  })),
)
const file = ref('cover')
const hidden = ref<string>()
const swapped = ref(false)
const visibleFiles = computed(() => {
  const rows = fileItems.value.filter((item) => item.value !== hidden.value)
  if (swapped.value) rows.unshift(...rows.splice(0, 2).reverse())
  return rows
})
function toggleRow() {
  hidden.value = hidden.value ? undefined : visibleFiles.value.find((item) => item.value !== file.value)?.value
}
const opened = ref('')
const openedName = computed(() => fileItems.value.find((item) => item.value === opened.value)?.label ?? opened.value)
const channelItems = computed<ListItem[]>(() => [
  { value: 'general', label: t('gallery.controls.lists.channelItems.general') },
  { value: 'design', label: t('gallery.controls.lists.channelItems.design') },
  { value: 'releases', label: t('gallery.controls.lists.channelItems.releases') },
  {
    value: 'archive',
    label: t('gallery.controls.lists.channelItems.archive'),
    description: t('gallery.controls.lists.channelItems.readOnly'),
    disabled: true,
  },
  { value: 'support', label: t('gallery.controls.lists.channelItems.support') },
])
const channels = ref(['general', 'releases'])

const syncOptions = computed(() => [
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
</script>

<template>
  <div class="stack">
    <GallerySection :title="t('gallery.controls.sections.buttons')" files="AppButton" layout="row">
      <AppButton variant="primary"> <Plus :size="15" /> {{ t('gallery.controls.buttons.new') }} </AppButton>
      <AppButton>{{ t('gallery.controls.buttons.outline') }}</AppButton>
      <AppButton variant="ghost">{{ t('gallery.controls.buttons.subtle') }}</AppButton>
      <AppButton variant="danger"> <Trash2 :size="15" /> {{ t('gallery.controls.buttons.delete') }} </AppButton>
      <AppButton size="sm">{{ t('gallery.controls.buttons.small') }}</AppButton>
      <AppButton disabled>{{ t('gallery.controls.buttons.disabled') }}</AppButton>
      <!-- @bodyshell-example tooltip -->
      <AppTooltip :text="t('gallery.controls.buttons.more')">
        <AppButton size="icon" :aria-label="t('gallery.controls.buttons.more')">
          <Ellipsis :size="16" />
        </AppButton>
      </AppTooltip>
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection :title="t('gallery.controls.sections.toggles')" files="ToggleButton" layout="row">
      <!-- @bodyshell-example toggle-button -->
      <ToggleButton v-model="bold" size="icon" :label="t('gallery.controls.toggles.bold')">
        <Bold :size="16" />
      </ToggleButton>
      <ToggleButton v-model="italic" size="icon" :label="t('gallery.controls.toggles.italic')">
        <Italic :size="16" />
      </ToggleButton>
      <ToggleButton v-model="underline" size="icon" :label="t('gallery.controls.toggles.underline')">
        <Underline :size="16" />
      </ToggleButton>
      <ToggleButton v-model="pinned"> <Pin :size="15" /> {{ t('gallery.controls.toggles.pin') }} </ToggleButton>
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection :title="t('gallery.controls.sections.choices')">
      <!-- @bodyshell-example menu-select -->
      <div class="setting-row">
        <span class="setting-row__label">{{ t('gallery.controls.choices.dropdown') }}</span>
        <MenuSelect v-model="density" :options="densityOptions" :label="t('gallery.controls.choices.density')" />
      </div>
      <!-- @bodyshell-example-end -->
      <!-- @bodyshell-example segmented-control -->
      <div class="setting-row">
        <span class="setting-row__label">{{ t('gallery.controls.choices.segmented') }}</span>
        <SegmentedControl v-model="layout" :options="layoutOptions" :label="t('gallery.controls.choices.layout')" />
      </div>
      <!-- @bodyshell-example-end -->
      <!-- @bodyshell-example slider-control -->
      <div class="setting-row">
        <span class="setting-row__label">
          {{ t('gallery.controls.choices.slider', { value: n(volume / 100, 'percent') }) }}
        </span>
        <SliderControl v-model="volume" :min="0" :max="100" :step="1" :label="t('gallery.controls.choices.volume')" />
      </div>
      <!-- @bodyshell-example-end -->
      <!-- @bodyshell-example switch-control -->
      <!-- In a label, a click on its text toggles the switch too. -->
      <label class="setting-row">
        <span class="setting-row__label">{{ t('gallery.controls.choices.notifications') }}</span>
        <SwitchControl v-model="notifications" :label="t('gallery.controls.choices.notifications')" />
      </label>
      <label class="setting-row">
        <span class="setting-row__label">{{ t('gallery.controls.choices.mobileSync') }}</span>
        <SwitchControl v-model="mobileSync" :label="t('gallery.controls.choices.mobileSync')" disabled />
      </label>
      <!-- @bodyshell-example-end -->
      <!-- @bodyshell-example checkbox-control -->
      <div class="setting-row">
        <span class="setting-row__label">{{ t('gallery.controls.choices.checkbox') }}</span>
        <CheckboxControl v-model="remember" :label="t('gallery.controls.choices.remember')" />
      </div>
      <div class="setting-row">
        <span class="setting-row__label">{{ t('gallery.controls.choices.mixed') }}</span>
        <div class="controls__formats">
          <CheckboxControl v-model="allFormats" :label="t('gallery.controls.choices.allFormats')" />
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
        <span class="setting-row__label">{{ t('gallery.controls.choices.rating', { value: rating, max: 5 }) }}</span>
        <RatingControl v-model="rating" :label="t('gallery.controls.choices.ratingLabel')" clearable />
      </div>
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection :title="t('gallery.controls.sections.radios')" files="RadioGroup">
      <!-- @bodyshell-example radio-group -->
      <RadioGroup v-model="sync" :options="syncOptions" :label="t('gallery.controls.radios.label')" />
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection :title="t('gallery.controls.sections.lists')" files="AppList" layout="grid">
      <!-- @bodyshell-example list -->
      <div class="gallery-column">
        <AppList
          v-model="file"
          :items="visibleFiles"
          :label="t('gallery.controls.lists.files')"
          max-height="188px"
          @open="opened = $event.value"
        />
        <div class="gallery-row">
          <AppButton @click="swapped = !swapped">{{ t('gallery.controls.lists.swap') }}</AppButton>
          <AppButton @click="toggleRow">
            {{ hidden ? t('gallery.controls.lists.restoreRow') : t('gallery.controls.lists.hideRow') }}
          </AppButton>
        </div>
        <p class="gallery-note" aria-live="polite">
          {{ opened ? t('gallery.controls.lists.opened', { name: openedName }) : t('gallery.controls.lists.openHint') }}
        </p>
      </div>
      <div class="gallery-column">
        <AppList v-model="channels" :items="channelItems" :label="t('gallery.controls.lists.channels')" multiple />
        <p class="gallery-note">{{ t('gallery.controls.lists.several') }}</p>
      </div>
      <div class="gallery-column">
        <AppList :items="[]" :label="t('gallery.controls.lists.recent')" />
      </div>
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection :title="t('gallery.controls.sections.color')" files="ColorPicker" layout="row">
      <!-- @bodyshell-example color-picker -->
      <ColorPicker v-model="accent" :label="t('gallery.controls.color.accent')" :presets="colorPresets" />
      <ColorPicker v-model="tint" :label="t('gallery.controls.color.tint')" alpha />
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <!-- @bodyshell-example settings-card -->
    <SettingsCard :title="t('gallery.controls.settingsCard.title')" :icon="LayoutGrid">
      <template #actions>
        <SwitchControl v-model="notifications" :label="t('gallery.controls.settingsCard.turnOn')" />
      </template>
      <div class="setting-row">
        <span class="setting-row__label">{{ t('gallery.controls.settingsCard.row') }}</span>
        <MenuSelect v-model="density" :options="densityOptions" :label="t('gallery.controls.choices.density')" />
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
