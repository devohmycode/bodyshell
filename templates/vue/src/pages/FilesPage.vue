<script setup lang="ts">
// File browser (the files module): places and drives on the left, the folder in the middle as a list or as tiles,
// and a preview of the chosen item on the right. The desktop shell reads the disk; a Chromium browser reads a folder
// the user picks.
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Film,
  FolderOpen,
  FolderSearch,
  HardDrive,
  House,
  Image,
  LayoutGrid,
  Monitor,
  Music,
  PanelRight,
  Pencil,
  RotateCw,
  Search,
  TriangleAlert,
  X,
} from '@lucide/vue'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch, type Component } from 'vue'
import { useI18n } from 'vue-i18n'
import { extensionOf, iconOf } from '@/files/kinds'
import { fileSource } from '@/files/source'
import type { PlaceId } from '@/files/types'
import { useFileBrowser, type FileRow, type SortColumn } from '@/files/useFileBrowser'

const { t, locale } = useI18n()
const source = fileSource()
const browser = source ? useFileBrowser(source) : null

const tiles = ref(false)
const showPreview = ref(true)
const editingPath = ref(false)
const pathText = ref('')
const copied = ref(false)
const pathInput = useTemplateRef<HTMLInputElement>('pathInput')
const filterInput = useTemplateRef<HTMLInputElement>('filterInput')
const crumbBar = useTemplateRef<HTMLElement>('crumbBar')

const PLACE_ICONS: Record<PlaceId, Component> = {
  home: House,
  desktop: Monitor,
  documents: FolderOpen,
  downloads: Download,
  pictures: Image,
  music: Music,
  videos: Film,
  picked: FolderOpen,
}
const COLUMNS: SortColumn[] = ['name', 'modified', 'kind', 'size']

// Short in the list, longer in the preview pane.
const shortDate = computed(() => new Intl.DateTimeFormat(locale.value, { dateStyle: 'short', timeStyle: 'short' }))
const longDate = computed(() => new Intl.DateTimeFormat(locale.value, { dateStyle: 'medium', timeStyle: 'short' }))

/** "12.4 MB", "12,4 Mo": the units of the language, the number in its notation. */
function sizeText(bytes: number | null): string {
  if (bytes === null) return ''
  const units = ['b', 'kb', 'mb', 'gb', 'tb'] as const
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit++
  }
  const n = new Intl.NumberFormat(locale.value, { maximumFractionDigits: unit && value < 10 ? 1 : 0 }).format(value)
  return t(`files.size.${units[unit]}`, { n })
}

function dateText(ms: number | null, long = false): string {
  return ms === null ? '' : (long ? longDate : shortDate).value.format(ms)
}

function kindText(row: FileRow): string {
  const ext = extensionOf(row.name)
  return row.kind === 'other' && ext ? t('files.fileOf', { ext: ext.toUpperCase() }) : t(`files.kind.${row.kind}`)
}

const status = computed(() => {
  if (!browser) return ''
  const total = t('files.items', browser.entries.value.length)
  return browser.filter.value.trim() ? t('files.filtered', { shown: browser.rows.value.length, total }) : total
})

const errorText = computed(() => {
  const error = browser?.error.value
  return error ? t(`files.error.${error.code}`, { subject: error.subject }) : ''
})

function editPath() {
  if (!browser || browser.source.kind !== 'system') return
  pathText.value = browser.currentPath.value ?? ''
  editingPath.value = true
  void nextTick(() => pathInput.value?.select())
}

async function commitPath() {
  editingPath.value = false
  if (browser && pathText.value.trim()) await browser.go(pathText.value.trim())
}

async function copyPath() {
  const path = browser?.selected.value?.path ?? browser?.currentPath.value
  if (!path) return
  await navigator.clipboard.writeText(path).catch(() => {})
  copied.value = true
  setTimeout(() => (copied.value = false), 1500)
}

function select(row: FileRow) {
  if (browser) browser.selectedPath.value = row.path
}

/** Arrow keys move the selection; Enter opens it. */
function onListKey(event: KeyboardEvent) {
  if (!browser) return
  const rows = browser.rows.value
  const index = rows.findIndex((r) => r.path === browser.selectedPath.value)
  const step = tiles.value ? { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 1, ArrowUp: -1 } : { ArrowDown: 1, ArrowUp: -1 }
  const move = (step as Record<string, number>)[event.key]
  if (move !== undefined && !event.altKey) {
    const next = rows[Math.min(rows.length - 1, Math.max(0, index + move))]
    if (next) {
      browser.selectedPath.value = next.path
      void nextTick(() => document.getElementById(rowId(next))?.scrollIntoView({ block: 'nearest' }))
    }
    event.preventDefault()
  } else if (event.key === 'Enter' && index >= 0) {
    void browser.open(rows[index]!)
    event.preventDefault()
  }
}

/** Page shortcuts: Backspace or Alt+Left back, Alt+Right forward, Alt+Up up, F5 refresh, Ctrl+L path, Ctrl+F filter. */
function onPageKey(event: KeyboardEvent) {
  // Not while a dialog or menu of the app has the keyboard.
  if (
    !browser ||
    event.defaultPrevented ||
    (event.target instanceof Element && event.target.closest('[role="dialog"], [role="menu"]'))
  )
    return
  const typing =
    event.target instanceof HTMLInputElement ||
    event.target instanceof HTMLTextAreaElement ||
    (event.target instanceof HTMLElement && event.target.isContentEditable)
  const ctrl = event.ctrlKey || event.metaKey
  let handled = true
  if (event.key === 'F5') void browser.refresh()
  else if (ctrl && event.key.toLowerCase() === 'l') editPath()
  else if (ctrl && event.key.toLowerCase() === 'f') filterInput.value?.focus()
  else if (typing) handled = false
  else if ((event.key === 'Backspace' && !event.altKey) || (event.altKey && event.key === 'ArrowLeft'))
    void browser.goBack()
  else if (event.altKey && event.key === 'ArrowRight') void browser.goForward()
  else if (event.altKey && event.key === 'ArrowUp') void browser.goUp()
  else handled = false
  if (handled) event.preventDefault()
}

function rowId(row: FileRow): string {
  return `file-${encodeURIComponent(row.path)}`
}

// Keep the open folder, at the end of the path, in sight.
watch(
  () => browser?.crumbs.value,
  () =>
    void nextTick(() => {
      if (crumbBar.value) crumbBar.value.scrollLeft = crumbBar.value.scrollWidth
    }),
)

onMounted(() => {
  window.addEventListener('keydown', onPageKey)
  void browser?.init()
})
onBeforeUnmount(() => window.removeEventListener('keydown', onPageKey))
</script>

<template>
  <div class="files">
    <h1 class="files__sr">{{ t('pages.files') }}</h1>

    <!-- No way to read folders here. -->
    <div v-if="!browser" class="files__notice">
      <FolderSearch :size="40" aria-hidden="true" />
      <h2>{{ t('files.unsupported.title') }}</h2>
      <p>{{ t('files.unsupported.body') }}</p>
    </div>

    <template v-else>
      <!-- Toolbar: back, forward, up, refresh, the path, the filter, the view. -->
      <header class="files__toolbar">
        <div class="files__nav">
          <button
            class="icon-button"
            type="button"
            :disabled="!browser.canGoBack.value"
            :title="t('files.back')"
            :aria-label="t('files.back')"
            @click="browser.goBack()"
          >
            <ArrowLeft :size="16" />
          </button>
          <button
            class="icon-button"
            type="button"
            :disabled="!browser.canGoForward.value"
            :title="t('files.forward')"
            :aria-label="t('files.forward')"
            @click="browser.goForward()"
          >
            <ArrowRight :size="16" />
          </button>
          <button
            class="icon-button"
            type="button"
            :disabled="!browser.canGoUp.value"
            :title="t('files.up')"
            :aria-label="t('files.up')"
            @click="browser.goUp()"
          >
            <ArrowUp :size="16" />
          </button>
          <button
            class="icon-button"
            type="button"
            :disabled="browser.currentPath.value === null"
            :title="t('files.refresh')"
            :aria-label="t('files.refresh')"
            @click="browser.refresh()"
          >
            <RotateCw :size="15" />
          </button>
        </div>

        <div class="files__path">
          <input
            v-if="editingPath"
            ref="pathInput"
            v-model="pathText"
            class="files__path-input"
            :aria-label="t('files.path')"
            spellcheck="false"
            @keydown.enter.prevent="commitPath"
            @keydown.escape.prevent="editingPath = false"
            @blur="editingPath = false"
          />
          <template v-else>
            <nav ref="crumbBar" class="files__crumbs" :aria-label="t('files.path')">
              <template v-for="(crumb, index) in browser.crumbs.value" :key="crumb.path">
                <ChevronRight v-if="index > 0" :size="13" class="files__crumb-sep" aria-hidden="true" />
                <button
                  type="button"
                  class="files__crumb"
                  :aria-current="index === browser.crumbs.value.length - 1 ? 'location' : undefined"
                  @click="browser.go(crumb.path)"
                >
                  {{ crumb.name }}
                </button>
              </template>
            </nav>
            <button
              v-if="browser.source.kind === 'system'"
              class="files__path-edit"
              type="button"
              :title="t('files.editPath')"
              :aria-label="t('files.editPath')"
              @click="editPath"
            >
              <Pencil :size="13" />
            </button>
          </template>
        </div>

        <label class="files__filter">
          <Search :size="14" aria-hidden="true" />
          <input
            ref="filterInput"
            v-model="browser.filter.value"
            :placeholder="t('files.filter')"
            :aria-label="t('files.filter')"
            spellcheck="false"
          />
        </label>

        <div class="files__view">
          <button
            class="icon-button"
            type="button"
            :aria-pressed="tiles"
            :title="t('files.tiles')"
            :aria-label="t('files.tiles')"
            @click="tiles = !tiles"
          >
            <LayoutGrid :size="15" />
          </button>
          <button
            class="icon-button"
            type="button"
            :aria-pressed="browser.showHidden.value"
            :title="t('files.hidden')"
            :aria-label="t('files.hidden')"
            @click="browser.showHidden.value = !browser.showHidden.value"
          >
            <Eye :size="15" />
          </button>
          <button
            class="icon-button"
            type="button"
            :aria-pressed="showPreview"
            :title="t('files.preview')"
            :aria-label="t('files.preview')"
            @click="showPreview = !showPreview"
          >
            <PanelRight :size="15" />
          </button>
        </div>
      </header>

      <!-- What went wrong, until the next folder opens. -->
      <div v-if="browser.error.value" class="files__error" role="alert">
        <TriangleAlert :size="16" aria-hidden="true" />
        <span>{{ errorText }}</span>
        <button
          class="files__error-close"
          type="button"
          :aria-label="t('common.close')"
          @click="browser.error.value = null"
        >
          <X :size="14" />
        </button>
      </div>

      <div class="files__body" :class="{ 'files__body--preview': showPreview }">
        <!-- Places and drives -->
        <aside class="files__side card">
          <h2 class="files__label">{{ t('files.places') }}</h2>
          <button
            v-for="place in browser.places.value"
            :key="place.path"
            type="button"
            class="files__side-row"
            :title="place.path"
            :aria-current="place.path === browser.currentPath.value ? 'location' : undefined"
            @click="browser.go(place.path)"
          >
            <component :is="PLACE_ICONS[place.id]" :size="16" aria-hidden="true" />
            <span>{{ place.name ?? t(`files.place.${place.id}`) }}</span>
          </button>
          <button
            v-if="browser.source.pick"
            type="button"
            class="files__side-row files__side-row--action"
            @click="browser.pick()"
          >
            <FolderSearch :size="16" aria-hidden="true" />
            <span>{{ browser.places.value.length ? t('files.pick.another') : t('files.pick.action') }}</span>
          </button>

          <template v-if="browser.drives.value.length">
            <h2 class="files__label files__label--drives">{{ t('files.drives') }}</h2>
            <button
              v-for="drive in browser.drives.value"
              :key="drive.path"
              type="button"
              class="files__side-row files__drive"
              :title="drive.path"
              @click="browser.go(drive.path)"
            >
              <HardDrive :size="16" aria-hidden="true" />
              <span class="files__drive-text">
                <span class="files__drive-name">{{ drive.name }}</span>
                <span class="files__meter" role="presentation">
                  <span :style="{ width: `${drive.total ? Math.round((1 - drive.free / drive.total) * 100) : 0}%` }" />
                </span>
                <span class="files__caption">{{
                  t('files.driveFree', { free: sizeText(drive.free), total: sizeText(drive.total) })
                }}</span>
              </span>
            </button>
          </template>
        </aside>

        <!-- The folder -->
        <section class="files__folder card" :aria-busy="browser.loading.value">
          <div v-if="browser.loading.value" class="files__loading" role="progressbar" />

          <!-- Browser source, nothing picked yet. -->
          <div v-if="browser.currentPath.value === null && browser.source.pick" class="files__notice">
            <FolderSearch :size="36" aria-hidden="true" />
            <h2>{{ t('files.pick.title') }}</h2>
            <p>{{ t('files.pick.body') }}</p>
            <button class="outline-button" type="button" @click="browser.pick()">{{ t('files.pick.action') }}</button>
          </div>

          <template v-else>
            <!-- Column headers (list only): a click sorts, a second one reverses. -->
            <div v-if="!tiles" class="files__head">
              <button
                v-for="column in COLUMNS"
                :key="column"
                type="button"
                :class="`files__col files__col--${column}`"
                :aria-sort="
                  browser.sortColumn.value === column
                    ? browser.sortDescending.value
                      ? 'descending'
                      : 'ascending'
                    : undefined
                "
                @click="browser.sortBy(column)"
              >
                {{ t(`files.columns.${column}`) }}
                <template v-if="browser.sortColumn.value === column">
                  <ArrowDown v-if="browser.sortDescending.value" :size="12" aria-hidden="true" />
                  <ArrowUp v-else :size="12" aria-hidden="true" />
                </template>
              </button>
            </div>

            <div
              class="files__items"
              :class="{ 'files__items--tiles': tiles }"
              role="listbox"
              tabindex="0"
              :aria-label="browser.folderName.value"
              :aria-activedescendant="browser.selected.value ? rowId(browser.selected.value) : undefined"
              @keydown="onListKey"
            >
              <div
                v-for="row in browser.rows.value"
                :id="rowId(row)"
                :key="row.path"
                class="files__row"
                :class="{ 'files__row--hidden': row.hidden, 'files__row--folder': row.isFolder }"
                role="option"
                :aria-selected="row.path === browser.selectedPath.value"
                :title="tiles ? row.name : undefined"
                @click="select(row)"
                @dblclick="browser.open(row)"
              >
                <span class="files__col files__col--name">
                  <component :is="iconOf(row.kind)" :size="tiles ? 34 : 16" class="files__icon" aria-hidden="true" />
                  <span class="files__name">{{ row.name }}</span>
                </span>
                <template v-if="!tiles">
                  <span class="files__col files__col--modified">{{ dateText(row.modified) }}</span>
                  <span class="files__col files__col--kind">{{ kindText(row) }}</span>
                  <span class="files__col files__col--size">{{ sizeText(row.size) }}</span>
                </template>
              </div>
            </div>

            <p v-if="!browser.loading.value && !browser.error.value && !browser.rows.value.length" class="files__empty">
              {{ browser.entries.value.length ? t('files.noMatch') : t('files.empty') }}
            </p>
          </template>
        </section>

        <!-- Preview of the chosen item, or of the folder when nothing is chosen. -->
        <aside v-if="showPreview" class="files__preview card">
          <div class="files__preview-art">
            <img v-if="browser.previewImage.value" :src="browser.previewImage.value" alt="" />
            <component
              :is="browser.selected.value ? iconOf(browser.selected.value.kind) : FolderOpen"
              v-else
              :size="56"
              aria-hidden="true"
            />
          </div>
          <h2 class="files__preview-name">{{ browser.selected.value?.name ?? browser.folderName.value }}</h2>
          <dl class="files__facts">
            <template v-if="browser.selected.value">
              <dt>{{ t('files.fact.kind') }}</dt>
              <dd>{{ kindText(browser.selected.value) }}</dd>
              <template v-if="!browser.selected.value.isFolder">
                <dt>{{ t('files.fact.size') }}</dt>
                <dd>{{ sizeText(browser.selected.value.size) }}</dd>
              </template>
              <template v-if="browser.selected.value.modified !== null">
                <dt>{{ t('files.fact.modified') }}</dt>
                <dd>{{ dateText(browser.selected.value.modified, true) }}</dd>
              </template>
            </template>
            <template v-else-if="browser.currentPath.value !== null">
              <dt>{{ t('files.fact.contents') }}</dt>
              <dd>{{ t('files.items', browser.entries.value.length) }}</dd>
              <dt>{{ t('files.fact.location') }}</dt>
              <dd class="files__break">{{ browser.currentPath.value }}</dd>
            </template>
          </dl>
          <pre v-if="browser.previewText.value !== null" class="files__text">{{ browser.previewText.value }}</pre>
          <div class="files__actions">
            <button
              v-if="browser.selected.value"
              class="files__primary"
              type="button"
              @click="browser.open(browser.selected.value)"
            >
              {{ t('files.open') }}
            </button>
            <button
              v-if="browser.source.kind === 'system' && browser.currentPath.value !== null"
              class="outline-button"
              type="button"
              @click="copyPath"
            >
              <Copy :size="14" aria-hidden="true" />
              {{ copied ? t('files.copied') : t('files.copyPath') }}
            </button>
            <button
              v-if="browser.source.reveal && browser.currentPath.value !== null"
              class="files__ghost"
              type="button"
              @click="browser.reveal()"
            >
              <ExternalLink :size="14" aria-hidden="true" />
              {{ t('files.showInSystem') }}
            </button>
          </div>
        </aside>
      </div>

      <footer class="files__status">{{ status }}</footer>
    </template>
  </div>
</template>

<style scoped>
.files {
  display: flex;
  height: 100%;
  flex-direction: column;
  padding: 16px 20px 10px;
  gap: 12px;
}

.files__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.files__toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
}

.files__nav,
.files__view {
  display: flex;
  gap: 4px;
}

.files__view .icon-button[aria-pressed='true'] {
  border-color: hsl(var(--accent) / 60%);
  background: hsl(var(--accent) / 22%);
}

.files__path {
  display: flex;
  min-width: 0;
  height: 34px;
  flex: 1;
  align-items: center;
  border: 1px solid hsl(var(--field-line));
  border-radius: var(--radius);
  background: hsl(var(--input) / 70%);
}

.files__crumbs {
  display: flex;
  min-width: 0;
  flex: 1;
  align-items: center;
  padding: 0 4px;
  overflow-x: auto;
  scrollbar-width: none;
  white-space: nowrap;
}

.files__crumb {
  padding: 3px 6px;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  font-size: 0.88rem;
}

.files__crumb:hover {
  background: hsl(var(--fg) / 8%);
}

.files__crumb[aria-current='location'] {
  font-weight: 600;
}

.files__crumb-sep {
  flex: 0 0 auto;
  color: hsl(var(--muted));
}

.files__path-edit {
  display: grid;
  width: 28px;
  height: 28px;
  margin-right: 3px;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: hsl(var(--icon));
  place-items: center;
}

.files__path-edit:hover {
  background: hsl(var(--fg) / 8%);
}

.files__path-input {
  width: 100%;
  height: 100%;
  padding: 0 10px;
  border: 0;
  border-radius: var(--radius);
  background: transparent;
}

.files__filter {
  display: flex;
  width: 200px;
  height: 34px;
  align-items: center;
  padding: 0 10px;
  border: 1px solid hsl(var(--field-line));
  border-radius: var(--radius);
  background: hsl(var(--input) / 70%);
  color: hsl(var(--muted));
  gap: 8px;
}

.files__filter input {
  min-width: 0;
  flex: 1;
  border: 0;
  background: transparent;
  color: hsl(var(--fg));
  outline: none;
}

.files__filter:focus-within {
  outline: 2px solid hsl(var(--accent) / 70%);
  outline-offset: 2px;
}

.files__error {
  display: flex;
  align-items: center;
  padding: 8px 12px;
  border: 1px solid hsl(var(--danger) / 60%);
  border-radius: var(--radius);
  background: hsl(var(--danger) / 12%);
  gap: 10px;
}

.files__error svg {
  color: hsl(var(--danger));
}

.files__error span {
  flex: 1;
}

.files__error-close {
  display: grid;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  place-items: center;
}

.files__body {
  display: grid;
  min-height: 0;
  flex: 1;
  grid-template-columns: 190px minmax(0, 1fr);
  gap: 12px;
}

.files__body--preview {
  grid-template-columns: 190px minmax(0, 1fr) 250px;
}

.files__side,
.files__preview {
  display: flex;
  min-height: 0;
  flex-direction: column;
  padding: 12px 8px;
  overflow: auto;
}

.files__label {
  margin: 0 10px 6px;
  color: hsl(var(--muted));
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.files__label--drives {
  margin-top: 16px;
}

.files__side-row {
  display: flex;
  align-items: center;
  padding: 7px 10px;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  font-size: 0.9rem;
  gap: 10px;
  text-align: left;
}

.files__side-row span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.files__side-row:hover {
  background: hsl(var(--fg) / 7%);
}

.files__side-row[aria-current='location'] {
  background: hsl(var(--accent) / 18%);
}

.files__side-row--action {
  color: hsl(var(--accent));
}

.files__drive {
  align-items: flex-start;
}

.files__drive-text {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  gap: 4px;
}

.files__drive-text > span {
  white-space: normal;
}

.files__meter {
  height: 4px;
  overflow: hidden;
  border-radius: 2px;
  background: hsl(var(--fg) / 10%);
}

.files__meter span {
  display: block;
  height: 100%;
  background: hsl(var(--accent));
}

.files__caption {
  color: hsl(var(--muted));
  font-size: 0.76rem;
}

.files__folder {
  position: relative;
  display: flex;
  min-height: 0;
  flex-direction: column;
  padding: 8px 0 8px 8px;
  container-type: inline-size;
}

.files__loading {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  height: 2px;
  background: linear-gradient(90deg, transparent, hsl(var(--accent)), transparent);
  background-size: 50% 100%;
  animation: files-loading 1.1s linear infinite;
}

@keyframes files-loading {
  from {
    background-position: -50% 0;
  }
  to {
    background-position: 150% 0;
  }
}

.files__head,
.files__row {
  display: grid;
  align-items: center;
  grid-template-columns: minmax(0, 1fr) 150px 120px 80px;
  gap: 10px;
}

.files__head {
  padding: 0 18px 4px 10px;
}

.files__head .files__col {
  display: inline-flex;
  align-items: center;
  padding: 4px 0;
  border: 0;
  background: transparent;
  color: hsl(var(--muted));
  font-size: 0.78rem;
  gap: 4px;
}

.files__head .files__col--size {
  justify-content: flex-end;
}

.files__items {
  min-height: 0;
  flex: 1;
  padding-right: 8px;
  overflow: auto;
  outline: none;
}

.files__items:focus-visible {
  box-shadow: inset 0 0 0 2px hsl(var(--accent) / 50%);
  border-radius: var(--radius-sm);
}

.files__row {
  padding: 6px 10px;
  border-radius: var(--radius-sm);
  cursor: default;
  font-size: 0.9rem;
  user-select: none;
}

.files__row:hover {
  background: hsl(var(--fg) / 6%);
}

.files__row[aria-selected='true'] {
  background: hsl(var(--accent) / 22%);
}

.files__row--hidden {
  opacity: 0.55;
}

.files__col--name {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 10px;
}

.files__icon {
  flex: 0 0 auto;
  color: hsl(var(--muted));
}

.files__row--folder .files__icon {
  color: hsl(var(--accent));
}

.files__name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.files__row .files__col--modified,
.files__row .files__col--kind,
.files__row .files__col--size {
  overflow: hidden;
  color: hsl(var(--muted));
  font-size: 0.84rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.files__row .files__col--size {
  text-align: right;
}

/* A narrow folder pane drops the Kind column, then the Modified one. */
@container (max-width: 560px) {
  .files__head,
  .files__row {
    grid-template-columns: minmax(0, 1fr) 150px 80px;
  }

  .files__col--kind {
    display: none !important;
  }
}

@container (max-width: 430px) {
  .files__head,
  .files__row {
    grid-template-columns: minmax(0, 1fr) 80px;
  }

  .files__col--modified {
    display: none !important;
  }
}

.files__items--tiles {
  display: grid;
  align-content: start;
  grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
  gap: 6px;
}

.files__items--tiles .files__row {
  display: flex;
  padding: 10px 6px;
}

.files__items--tiles .files__col--name {
  width: 100%;
  flex-direction: column;
  gap: 6px;
}

.files__items--tiles .files__name {
  display: -webkit-box;
  max-width: 100%;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  text-align: center;
  white-space: normal;
  word-break: break-word;
}

.files__empty {
  position: absolute;
  top: 50%;
  left: 50%;
  margin: 0;
  color: hsl(var(--muted));
  transform: translate(-50%, -50%);
}

.files__notice {
  display: flex;
  max-width: 420px;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  margin: 0 auto;
  color: hsl(var(--muted));
  gap: 8px;
  text-align: center;
}

.files__notice h2 {
  margin: 4px 0 0;
  color: hsl(var(--fg));
  font-size: 1.05rem;
}

.files__notice p {
  margin: 0 0 8px;
  line-height: 1.5;
}

.files__preview {
  padding: 14px;
  gap: 12px;
}

.files__preview-art {
  display: grid;
  height: 140px;
  flex: 0 0 auto;
  color: hsl(var(--accent));
  place-items: center;
}

.files__preview-art img {
  max-width: 100%;
  max-height: 140px;
  border-radius: var(--radius-sm);
  object-fit: contain;
}

.files__preview-name {
  margin: 0;
  font-size: 1rem;
  overflow-wrap: anywhere;
}

.files__facts {
  display: grid;
  margin: 0;
  gap: 2px;
}

.files__facts dt {
  color: hsl(var(--muted));
  font-size: 0.76rem;
}

.files__facts dd {
  margin: 0 0 8px;
  font-size: 0.88rem;
}

.files__break {
  overflow-wrap: anywhere;
}

.files__text {
  max-height: 200px;
  margin: 0;
  padding: 8px 10px;
  overflow: hidden;
  border-radius: var(--radius-sm);
  background: hsl(var(--nested));
  font-family: var(--font-mono);
  font-size: 0.74rem;
  white-space: pre-wrap;
  word-break: break-word;
}

.files__actions {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.files__actions .outline-button {
  min-width: 0;
}

.files__primary {
  height: 34px;
  border: 0;
  border-radius: var(--radius);
  background: hsl(var(--accent));
  color: hsl(var(--accent-fg));
  font-size: 0.88rem;
}

.files__ghost {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 6px;
  border: 0;
  background: transparent;
  color: hsl(var(--muted));
  font-size: 0.85rem;
  gap: 8px;
}

.files__ghost:hover {
  color: hsl(var(--fg));
}

.files__status {
  color: hsl(var(--muted));
  font-size: 0.78rem;
}

@media (max-width: 800px) {
  .files__body,
  .files__body--preview {
    grid-template-columns: minmax(0, 1fr);
  }

  .files__side,
  .files__preview {
    display: none;
  }
}
</style>
