<script setup lang="ts">
import { Palette, Save } from '@lucide/vue'
import { computed, onScopeDispose, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAppearanceStore } from '@/stores/appearance'
import { themeStyles } from '@/appearance/defaults'
import { previewStyle } from '@/appearance/componentStyleSheet'
import type { StylePreferences } from '@/appearance/componentStyles'
import {
  edited,
  keysFor,
  layer,
  observeAppearance,
  optionsFor,
  states,
  targets,
  type Property,
  type Target,
} from '@/appearance/styleEditor'
import {
  EXCHANGE_LIMIT,
  exportStyles,
  importStyles,
  type ExchangeError,
  type ExchangeImport,
} from '@/appearance/styleExchange'
import type { IconTheme } from '@/appearance/types'
import SettingsCard from './ui/SettingsCard.vue'
import './componentStyleEditor.css'

// Vue's own appearance settings in an exchanged file: the icon sets.
type IconChoice = { folderIcons?: IconTheme; fileIcons?: IconTheme }
const iconKeys = ['folderIcons', 'fileIcons'] as const
const iconThemes: readonly string[] = ['default', 'outline', 'filled'] satisfies IconTheme[]
function readIconChoice(raw: Record<string, unknown>): IconChoice {
  const choice: IconChoice = {}
  for (const key of iconKeys) {
    const theme = raw[key]
    if (typeof theme === 'string' && iconThemes.includes(theme)) choice[key] = theme as IconTheme
  }
  return choice
}

function download(text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'component-styles.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url))
}

const { t } = useI18n()
const store = useAppearanceStore()
const pending = ref<StylePreferences>()
const pendingIcons = ref<IconChoice>()
const report = ref<ExchangeImport | { error: ExchangeError }>()
const picker = ref<HTMLInputElement>()
const applied = ref(false)
const target = ref<Target>('button')
const property = ref<Property>('radius')
const draft = computed(() => pending.value ?? store.state.componentStyles)
const local = computed(() => layer(draft.value, target.value))
const value = computed({
  get: () => local.value?.[property.value] ?? '',
  set: (selected) => {
    pending.value = edited(draft.value, target.value, property.value, String(selected))
  },
})
const keys = computed(() => keysFor(target.value))
watch(keys, () => {
  if (!keys.value.includes(property.value)) property.value = 'radius'
})
const name = computed(() =>
  target.value === 'global' ? (property.value === 'secondaryRole' ? 'card' : 'button') : target.value,
)
const sample = ref(previewStyle(name.value, { theme: themeStyles[store.resolvedTheme], preferences: draft.value }))
function refresh() {
  sample.value = previewStyle(name.value, {
    theme: themeStyles[store.resolvedTheme],
    preferences: target.value === 'global' ? { global: draft.value.global ?? {} } : draft.value,
  })
}
watch([name, draft, target], refresh)
onScopeDispose(observeAppearance(refresh))
function cancel() {
  pending.value = undefined
  pendingIcons.value = undefined
  report.value = undefined
  applied.value = false
}
function apply() {
  Object.assign(store.state, { componentStyles: draft.value }, pendingIcons.value)
  pending.value = undefined
  pendingIcons.value = undefined
  report.value = undefined
  applied.value = true
}
function exportFile() {
  const { folderIcons, fileIcons } = store.state
  download(exportStyles(draft.value, 'vue', pendingIcons.value ?? { folderIcons, fileIcons }))
}
// A refused file changes neither the draft nor the preferences.
async function load(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  const result =
    file.size > EXCHANGE_LIMIT ? { error: 'size' as const } : importStyles(await file.text(), 'vue', readIconChoice)
  report.value = result
  if ('error' in result) return
  pending.value = result.styles
  pendingIcons.value = result.settings
  applied.value = false
}
const ownSettings = computed(() => {
  const loaded = report.value
  if (!loaded || 'error' in loaded) return ''
  return iconKeys
    .filter((key) => key in loaded.settings)
    .map((key) => t(`styleEditor.settingNames.${key}`))
    .join(', ')
})
</script>
<template>
  <SettingsCard :icon="Palette" :title="t('styleEditor.title')">
    <div class="style-editor" @keydown.esc.stop="cancel">
      <p>{{ t('styleEditor.hint') }}</p>
      <div class="style-editor__fields">
        <label
          >{{ t('styleEditor.target') }}
          <select v-model="target">
            <option v-for="key in targets" :key="key" :value="key">{{ t(`styleEditor.${key}`) }}</option>
          </select>
        </label>
        <label
          >{{ t('styleEditor.property') }}
          <select v-model="property">
            <option v-for="key in keys" :key="key" :value="key">{{ t(`styleEditor.${key}`) }}</option>
          </select>
        </label>
        <label
          >{{ t('styleEditor.value') }}
          <select v-model="value">
            <option value="">{{ t('styleEditor.inherit') }}</option>
            <option v-for="key in optionsFor(property)" :key="key" :value="key">
              {{ typeof key === 'number' ? key + ' px' : t(`styleEditor.${key}`) }}
            </option>
          </select>
        </label>
      </div>
      <fieldset class="style-editor__preview">
        <legend>{{ t('styleEditor.preview') }} · {{ t(`styleEditor.${name}`) }}</legend>
        <figure v-for="state in states" :key="state">
          <figcaption>{{ t(`styleEditor.${state}`) }}</figcaption>
          <span class="style-sample" :data-state="state" :data-name="name" :style="sample">
            <Save v-if="name === 'button'" :size="13" aria-hidden="true" />
            <small v-if="name === 'text-field'">{{ t('styleEditor.sample') }}</small>
            <span v-else>{{ name === 'button' ? t('styleEditor.action') : t('styleEditor.sample') }}</span>
            <small v-if="name !== 'button' && name !== 'text-field'">{{ t('styleEditor.secondary') }}</small>
          </span>
        </figure>
      </fieldset>
      <div class="style-editor__reset">
        <button type="button" :disabled="value === ''" @click="pending = edited(draft, target, property)">
          {{ t('styleEditor.resetProperty') }}
        </button>
        <button type="button" :disabled="!local" @click="pending = edited(draft, target)">
          {{ target === 'global' ? t('styleEditor.resetGlobal') : t('styleEditor.resetComponent') }}
        </button>
        <button type="button" :disabled="!draft.components && !draft.global" @click="pending = {}">
          {{ t('styleEditor.resetTheme') }}
        </button>
      </div>
      <div class="style-editor__exchange">
        <button type="button" @click="exportFile">{{ t('styleEditor.exportStyles') }}</button>
        <button type="button" @click="picker?.click()">{{ t('styleEditor.importStyles') }}</button>
        <input ref="picker" type="file" accept=".json,application/json" hidden @change="load" />
      </div>
      <template v-if="report">
        <p v-if="'error' in report" class="style-editor__report" role="alert">
          {{ t(`styleEditor.importErrors.${report.error}`) }}
        </p>
        <div v-else class="style-editor__report" role="status">
          <p>{{ t('styleEditor.imported') }}</p>
          <p v-if="ownSettings">{{ t('styleEditor.stackSettings', { names: ownSettings }) }}</p>
          <p v-if="report.foreign && report.foreign.keys.length">
            {{
              t('styleEditor.foreignSettings', {
                stack: report.foreign.stack ?? t('styleEditor.otherStack'),
                names: report.foreign.keys.join(', '),
              })
            }}
          </p>
          <template v-if="report.ignored.length">
            <p>{{ t('styleEditor.ignored', report.ignored.length) }}</p>
            <ul>
              <li v-for="(path, index) in report.ignored.slice(0, 20)" :key="index">
                <code>{{ path }}</code>
              </li>
              <li v-if="report.ignored.length > 20">{{ t('styleEditor.more', { n: report.ignored.length - 20 }) }}</li>
            </ul>
          </template>
        </div>
      </template>
      <div class="style-editor__actions">
        <span role="status">{{ pending ? t('styleEditor.pending') : applied ? t('styleEditor.saved') : '' }}</span>
        <button type="button" :disabled="!pending" @click="cancel">{{ t('styleEditor.cancel') }}</button>
        <button class="style-editor__apply" type="button" :disabled="!pending" @click="apply">
          {{ t('styleEditor.apply') }}
        </button>
      </div>
    </div>
  </SettingsCard>
</template>
