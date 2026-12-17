<script setup lang="ts">
import {
  Check,
  Waves,
  HardDrive,
  Image,
  RotateCcw,
  SlidersHorizontal,
  // @bodyshell:if agents
  Snowflake,
  // @bodyshell:end
  Sparkles,
  SunMoon,
  Type,
} from '@lucide/vue'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { motionModes, readMotion } from '@/motion'
import { BLEND_GROUPS, FONT_CHOICES, TINTS } from '@/appearance/catalog'
import { PAGE_IDS } from '@/appearance/defaults'
import type { BlendMode, BlendTarget, DriveStyle, IconTheme, ThemeMode } from '@/appearance/types'
import { useAppearanceStore } from '@/stores/appearance'
import IconGlyph from './IconGlyph.vue'
// @bodyshell:if styles
import SurfaceSettings from './SurfaceSettings.vue'
import ComponentStyleEditor from './ComponentStyleEditor.vue'
// @bodyshell:end
import MenuSelect from './ui/MenuSelect.vue'
import SettingsCard from './ui/SettingsCard.vue'
import SliderControl from './ui/SliderControl.vue'
import SwitchControl from './ui/SwitchControl.vue'

const { t, n } = useI18n()
const store = useAppearanceStore()
const overlay = computed(() => store.state.overlays[store.overlayKey])

const themeOptions = computed(() =>
  (['dark', 'light', 'system'] as const).map((value) => ({
    value,
    label: t(`appearance.themes.${value}`),
  })),
)
const motionOptions = computed(() =>
  motionModes.map((value) => ({ value, label: t(`appearance.motionModes.${value}`) })),
)
const iconOptions = computed(() =>
  (['default', 'outline', 'filled'] as const).map((value) => ({
    value,
    label: t(`appearance.iconThemes.${value}`),
  })),
)
// The curated choices first, then the fonts read from the device, and the saved font if it is in neither.
const fontOptions = computed(() => {
  const options = FONT_CHOICES.map((family) => ({ value: family, label: family || t('appearance.systemFont') }))
  for (const family of [...store.installedFonts, store.state.uiFont]) {
    if (!options.some((option) => option.value === family)) options.push({ value: family, label: family })
  }
  return options
})

const driveOptions = computed(() =>
  (['linearVertical', 'linearHorizontal', 'circular'] as const).map((value) => ({
    value,
    label: t(`appearance.driveStyles.${value}`),
  })),
)

const blendGroups = computed(() =>
  BLEND_GROUPS.map((group) => group.map((value) => ({ value, label: t(`blend.${value}`) }))),
)

const percent = (value: number) => n(value / 100, 'percent')

function previewBlend(value: string) {
  store.setBlendPreview(value as BlendMode)
}

function setBlendTarget(value: BlendTarget) {
  overlay.value.blendTarget = value
}
</script>

<template>
  <div class="stack">
    <SettingsCard :title="t('appearance.theme')" :icon="SunMoon">
      <template #actions>
        <MenuSelect
          :model-value="store.state.theme"
          :options="themeOptions"
          :label="t('appearance.theme')"
          @update:model-value="store.setTheme($event as ThemeMode)"
        />
      </template>
    </SettingsCard>

    <SettingsCard :title="t('appearance.motion')" :icon="Waves">
      <template #actions>
        <MenuSelect
          :model-value="store.state.motion"
          :options="motionOptions"
          :label="t('appearance.motion')"
          @update:model-value="store.state.motion = readMotion($event)"
        />
      </template>
    </SettingsCard>

    <SettingsCard :title="t('appearance.font')" :icon="Type" :nested="store.canListFonts">
      <template #actions>
        <MenuSelect
          :model-value="store.state.uiFont"
          :options="fontOptions"
          :label="t('appearance.font')"
          @update:model-value="store.setFont($event)"
        />
      </template>
      <div class="setting-row">
        <span class="setting-row__label">
          {{
            store.fontError
              ? t(store.fontError)
              : store.installedFonts.length
                ? t('appearance.fontsListed', store.installedFonts.length)
                : t('appearance.fontsHint')
          }}
        </span>
        <button class="outline-button" type="button" @click="store.loadInstalledFonts()">
          {{ t('appearance.listFonts') }}
        </button>
      </div>
    </SettingsCard>

    <!-- @bodyshell:if styles -->
    <ComponentStyleEditor />
    <!-- @bodyshell:end -->
    <SettingsCard :title="t('appearance.icons')" :icon="Image">
      <div class="setting-row">
        <span class="setting-row__label icon-label">
          <IconGlyph kind="folder" :theme="store.state.folderIcons" />
          {{ t('appearance.folders') }}
        </span>
        <MenuSelect
          :model-value="store.state.folderIcons"
          :options="iconOptions"
          :label="t('appearance.folderIcons')"
          @update:model-value="store.setFolderIcons($event as IconTheme)"
        />
      </div>
      <div class="setting-row">
        <span class="setting-row__label icon-label">
          <IconGlyph kind="file" :theme="store.state.fileIcons" />
          {{ t('appearance.files') }}
        </span>
        <MenuSelect
          :model-value="store.state.fileIcons"
          :options="iconOptions"
          :label="t('appearance.fileIcons')"
          @update:model-value="store.setFileIcons($event as IconTheme)"
        />
      </div>
    </SettingsCard>

    <SettingsCard :title="t('appearance.banner')" :icon="Image">
      <template #actions>
        <RouterLink class="outline-button" :to="{ name: 'home' }">
          {{ t('appearance.viewHome') }}
        </RouterLink>
        <SwitchControl
          :model-value="store.state.showBanner"
          :label="t('appearance.showBanner')"
          @update:model-value="store.state.showBanner = $event"
        />
      </template>
    </SettingsCard>

    <SettingsCard :title="t('appearance.effects')" :icon="Sparkles" :nested="store.state.effectsEnabled">
      <template #actions>
        <button
          v-if="store.state.effectsEnabled"
          class="icon-button"
          type="button"
          :aria-label="t('appearance.resetEffects')"
          @click="store.resetEffects()"
        >
          <RotateCcw :size="15" />
        </button>
        <SwitchControl
          :model-value="store.state.effectsEnabled"
          :label="t('appearance.enableEffects')"
          @update:model-value="store.state.effectsEnabled = $event"
        />
      </template>

      <!-- @bodyshell:if styles -->
      <SurfaceSettings v-if="store.state.effectsEnabled" />
      <!-- @bodyshell:end -->
      <template v-if="store.state.effectsEnabled">
        <div class="setting-row">
          <span class="setting-row__label">{{ t('appearance.sameSettings') }}</span>
          <SwitchControl
            :model-value="store.state.sameSettings"
            :label="t('appearance.sameSettingsShort')"
            @update:model-value="store.state.sameSettings = $event"
          />
        </div>
        <div class="setting-row">
          <span class="setting-row__label">{{ t('appearance.pauseOverlay') }}</span>
          <SwitchControl
            :model-value="store.state.pauseOverlayVideo"
            :label="t('appearance.pauseOverlayShort')"
            @update:model-value="store.state.pauseOverlayVideo = $event"
          />
        </div>
        <div class="setting-row">
          <span class="setting-row__label">{{ t('appearance.pauseBanner') }}</span>
          <SwitchControl
            :model-value="store.state.pauseBannerVideo"
            :label="t('appearance.pauseBannerShort')"
            @update:model-value="store.state.pauseBannerVideo = $event"
          />
        </div>

        <div
          v-if="!store.state.sameSettings"
          class="page-tabs"
          role="tablist"
          :aria-label="t('appearance.pageToCustomize')"
        >
          <button
            v-for="page in PAGE_IDS"
            :key="page"
            type="button"
            role="tab"
            :aria-selected="store.state.page === page"
            @click="store.setPage(page)"
          >
            {{ t(`pages.${page}`) }}
          </button>
        </div>

        <div class="setting-row">
          <span class="setting-row__label">{{
            t('appearance.withValue', { label: t('appearance.overlayBlur'), value: `${overlay.blur} px` })
          }}</span>
          <SliderControl v-model="overlay.blur" :min="0" :max="128" :step="1" :label="t('appearance.overlayBlur')" />
        </div>
        <div class="setting-row">
          <span class="setting-row__label">{{
            t('appearance.withValue', { label: t('appearance.overlayOpacity'), value: percent(overlay.opacity) })
          }}</span>
          <SliderControl
            v-model="overlay.opacity"
            :min="0"
            :max="50"
            :step="1"
            :label="t('appearance.overlayOpacity')"
          />
        </div>
        <div class="setting-row">
          <span class="setting-row__label">{{
            t('appearance.withValue', { label: t('appearance.mediaContrast'), value: percent(overlay.contrast) })
          }}</span>
          <SliderControl
            v-model="overlay.contrast"
            :min="50"
            :max="200"
            :step="1"
            :label="t('appearance.mediaContrast')"
          />
        </div>
        <div class="setting-row">
          <span class="setting-row__label">{{
            t('appearance.withValue', { label: t('appearance.mediaBrightness'), value: percent(overlay.brightness) })
          }}</span>
          <SliderControl
            v-model="overlay.brightness"
            :min="50"
            :max="200"
            :step="1"
            :label="t('appearance.mediaBrightness')"
          />
        </div>
        <div class="setting-row">
          <span class="setting-row__label">{{
            t('appearance.withValue', { label: t('appearance.overlayNoise'), value: percent(overlay.noise) })
          }}</span>
          <SliderControl v-model="overlay.noise" :min="0" :max="20" :step="1" :label="t('appearance.overlayNoise')" />
        </div>
        <div class="setting-row">
          <span class="setting-row__label">{{
            t('appearance.withValue', { label: t('appearance.noiseScale'), value: n(overlay.noiseScale) })
          }}</span>
          <SliderControl
            v-model="overlay.noiseScale"
            :min="0.2"
            :max="1"
            :step="0.1"
            :label="t('appearance.noiseScale')"
          />
        </div>
        <div class="setting-row">
          <span class="setting-row__label">{{ t('appearance.overlayBackground') }}</span>
          <div class="card__actions">
            <button class="outline-button" type="button" @click="store.openMediaDialog('overlay')">
              <Image :size="15" /> {{ t('media.manager') }}
            </button>
            <button
              class="icon-button"
              type="button"
              :aria-label="t('appearance.nextBackground')"
              @click="store.cycleBuiltin('overlay')"
            >
              <RotateCcw :size="15" />
            </button>
          </div>
        </div>
        <div class="setting-row">
          <span class="setting-row__label">{{ t('appearance.blendMode') }}</span>
          <MenuSelect
            :model-value="overlay.blend"
            :groups="blendGroups"
            :label="t('appearance.blendMode')"
            @preview="previewBlend"
            @close="store.setBlendPreview(null)"
            @update:model-value="overlay.blend = $event as BlendMode"
          />
        </div>

        <template v-if="overlay.blend !== 'normal'">
          <div class="setting-row">
            <span class="setting-row__label">{{ t('appearance.blendTarget') }}</span>
            <div class="page-tabs page-tabs--compact">
              <button type="button" :aria-pressed="overlay.blendTarget === 'ui'" @click="setBlendTarget('ui')">
                {{ t('appearance.blendInterface') }}
              </button>
              <button type="button" :aria-pressed="overlay.blendTarget === 'fill'" @click="setBlendTarget('fill')">
                {{ t('appearance.blendBackground') }}
              </button>
            </div>
          </div>
          <div v-if="overlay.blendTarget === 'fill'" class="setting-row">
            <span class="setting-row__label">{{ t('appearance.tint') }}</span>
            <div class="swatches">
              <button
                v-for="tint in TINTS"
                :key="tint"
                type="button"
                class="swatch"
                :style="{ background: tint }"
                :aria-label="tint"
                :aria-pressed="overlay.tint === tint"
                @click="overlay.tint = tint"
              >
                <Check v-if="overlay.tint === tint" :size="13" />
              </button>
              <label class="swatch swatch--custom">
                <input v-model="overlay.tint" type="color" :aria-label="t('appearance.customTint')" />
              </label>
            </div>
          </div>
        </template>
      </template>
    </SettingsCard>

    <!-- @bodyshell:if agents -->
    <SettingsCard :title="t('appearance.promptFrost')" :icon="Snowflake">
      <template #actions>
        <SwitchControl
          :model-value="store.state.promptFrost"
          :label="t('appearance.promptFrostShort')"
          @update:model-value="store.state.promptFrost = $event"
        />
      </template>
    </SettingsCard>
    <!-- @bodyshell:end -->

    <SettingsCard :title="t('appearance.style')" :icon="SlidersHorizontal">
      <template #actions>
        <button
          class="icon-button"
          type="button"
          :aria-label="t('appearance.resetStyle')"
          @click="store.resetFilters()"
        >
          <RotateCcw :size="15" />
        </button>
      </template>
      <div class="setting-row">
        <span class="setting-row__label">{{
          t('appearance.withValue', {
            label: t('appearance.brightness'),
            value: percent(store.state.filters.brightness),
          })
        }}</span>
        <SliderControl
          v-model="store.state.filters.brightness"
          :min="80"
          :max="200"
          :step="1"
          :label="t('appearance.brightness')"
        />
      </div>
      <div class="setting-row">
        <span class="setting-row__label">{{
          t('appearance.withValue', { label: t('appearance.contrast'), value: percent(store.state.filters.contrast) })
        }}</span>
        <SliderControl
          v-model="store.state.filters.contrast"
          :min="80"
          :max="200"
          :step="1"
          :label="t('appearance.contrast')"
        />
      </div>
      <div class="setting-row">
        <span class="setting-row__label">{{
          t('appearance.withValue', {
            label: t('appearance.dialogBlur'),
            value: `${store.state.filters.dialogBlur} px`,
          })
        }}</span>
        <SliderControl
          v-model="store.state.filters.dialogBlur"
          :min="0"
          :max="32"
          :step="1"
          :label="t('appearance.dialogBlurShort')"
        />
      </div>
    </SettingsCard>

    <SettingsCard :title="t('appearance.driveMeter')" :icon="HardDrive" :nested="store.state.showDriveMeter">
      <template #actions>
        <SwitchControl
          :model-value="store.state.showDriveMeter"
          :label="t('appearance.driveMeter')"
          @update:model-value="store.state.showDriveMeter = $event"
        />
      </template>
      <div v-if="store.state.showDriveMeter" class="setting-row">
        <span class="setting-row__label">{{ t('appearance.driveStyle') }}</span>
        <MenuSelect
          :model-value="store.state.driveStyle"
          :options="driveOptions"
          :label="t('appearance.driveStyleShort')"
          @update:model-value="store.setDriveStyle($event as DriveStyle)"
        />
      </div>
    </SettingsCard>
  </div>
</template>

<style scoped>
.page-tabs {
  display: flex;
  padding: 3px;
  border-radius: 9px;
  background: hsl(var(--bg) / 70%);
  gap: 2px;
}

.page-tabs button {
  flex: 1;
  padding: 6px 8px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: hsl(var(--muted));
  font-size: 0.78rem;
}

.page-tabs button[aria-selected='true'],
.page-tabs button[aria-pressed='true'] {
  background: hsl(var(--panel));
  color: hsl(var(--fg));
}

.page-tabs--compact {
  width: 210px;
  flex: 0 0 auto;
}

.swatches {
  display: flex;
  align-items: center;
  gap: 8px;
}

.swatch {
  display: grid;
  width: 22px;
  height: 22px;
  padding: 0;
  border: 1px solid hsl(0 0% 100% / 24%);
  border-radius: 50%;
  color: white;
  place-items: center;
}

.swatch[aria-pressed='true'] {
  box-shadow:
    0 0 0 2px hsl(var(--bg)),
    0 0 0 4px hsl(var(--fg));
}

.swatch--custom {
  background: conic-gradient(#7f97a3, #8d7f6a, #6f8f86, #6e8aa0, #7f97a3);
}

.swatch input {
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
}

.icon-label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
</style>
