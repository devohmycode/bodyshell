<script setup lang="ts">
// A command palette in a dialog: a search box over commands in groups, each with an icon and its
// shortcut keys. Typing ranks the commands: the whole label first, then its beginning, its words, the
// hidden keywords, and last words with a small typing mistake, never minding case or accents. With
// nothing typed, favourites and recent commands come first. Filters can narrow the list, and picking
// a command closes the palette. Shortcuts show as the system shows them, ⌘ on a Mac, and keys typed
// while an input method composes are left to it.
// After the catalogue of SIGMA-UI (MIT).
import { Search, Star } from '@lucide/vue'
import {
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxRoot,
  DialogContent,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
  ListboxContent,
  VisuallyHidden,
} from 'reka-ui'
import type { Component } from 'vue'
import KbdKey from '@/components/ui/KbdKey.vue'
import { foldText, formatShortcut, isComposing, searchCommands, type ShortcutPlatform } from './shared/commands'
import { useDialogKey } from './shared/use-dialog-key'
import './shared/dialog.css'
import './shared/popup.css'
import { computed, ref, useId, watch } from 'vue'
import { useI18n } from 'vue-i18n'

export interface CommandEntry {
  id: string
  label: string
  icon?: Component
  /** The keys of the command's shortcut, shown at the end of its row. */
  shortcut?: string[]
  /** Other words the search finds the command by. */
  keywords?: string
  disabled?: boolean
}

export interface CommandGroup {
  label?: string
  items: CommandEntry[]
}

/** A button above the list that narrows it, such as a scope of the app. */
export interface CommandFilter {
  id: string
  label: string
}

const props = withDefaults(
  defineProps<{
    groups: CommandGroup[]
    /** Names the palette for a screen reader. */
    title?: string
    placeholder?: string
    /** Shown when no command matches what was typed. */
    emptyText?: string
    /** The IDs of the favourite commands, in their order; given, the palette can add and remove them. */
    favourites?: string[]
    /** The IDs of the commands run lately, newest first; given, the palette can clear them. */
    recent?: string[]
    filters?: CommandFilter[]
    /** Shows shortcuts as Apple systems do, or as others do. Found from the browser by default. */
    platform?: ShortcutPlatform
  }>(),
  { favourites: undefined, recent: undefined, filters: () => [], platform: undefined },
)

const { t } = useI18n()
const titleText = computed(() => props.title ?? t('controls.commandPalette.title'))
const placeholderText = computed(() => props.placeholder ?? t('controls.commandPalette.placeholder'))
const emptyTextText = computed(() => props.emptyText ?? t('controls.commandPalette.empty'))
const keyNames = computed(() => {
  return {
    ctrl: t('controls.commandPalette.keys.ctrl'),
    alt: t('controls.commandPalette.keys.alt'),
    shift: t('controls.commandPalette.keys.shift'),
    meta: t('controls.commandPalette.keys.meta'),
    delete: t('controls.commandPalette.keys.delete'),
    backspace: t('controls.commandPalette.keys.backspace'),
    enter: t('controls.commandPalette.keys.enter'),
    escape: t('controls.commandPalette.keys.escape'),
    space: t('controls.commandPalette.keys.space'),
  }
})
const keysOf = (shortcut: string[]) =>
  formatShortcut(shortcut, { names: keyNames.value, ...(props.platform && { platform: props.platform }) })

const open = defineModel<boolean>('open', { required: true })
const panelKey = useDialogKey(open)
/** The ID of the chosen filter. */
const filter = defineModel<string>('filter')

const emit = defineEmits<{
  select: [id: string]
  toggleFavourite: [id: string]
  clearHistory: []
}>()

interface Section {
  key: string
  label?: string
  items: CommandEntry[]
}

const query = ref('')
const uid = useId()
const highlighted = ref<string>()
const input = ref<{ $el: HTMLInputElement }>()
const starred = computed(() => new Set(props.favourites ?? []))
const entries = computed(() => new Map(props.groups.flatMap((group) => group.items.map((item) => [item.id, item]))))

// With a search, one list from the best match down. Without, the favourites, the recent commands, then
// the groups with what is left.
const sections = computed<Section[]>(() => {
  if (foldText(query.value) !== '') {
    const found = searchCommands([...entries.value.values()], query.value)
    return found.length ? [{ key: 'results', items: found }] : []
  }
  const pick = (ids: string[]) => ids.flatMap((id) => entries.value.get(id) ?? [])
  const first = pick(props.favourites ?? [])
  const taken = new Set(first.map((item) => item.id))
  const latest = pick((props.recent ?? []).filter((id) => !taken.has(id)))
  for (const item of latest) taken.add(item.id)
  return [
    { key: 'favourites', label: t('controls.commandPalette.favourites'), items: first },
    { key: 'recent', label: t('controls.commandPalette.recent'), items: latest },
    ...props.groups.map((group, index) => ({
      key: `group-${index}`,
      label: group.label,
      items: group.items.filter((item) => !taken.has(item.id)),
    })),
  ].filter((section) => section.items.length > 0)
})
const shown = computed(() => sections.value.flatMap((section) => section.items))
const active = computed(() => shown.value.find((item) => item.id === highlighted.value))
const hasHistory = computed(() => (props.recent ?? []).some((id) => entries.value.has(id)))

watch(open, (value) => {
  if (value) query.value = ''
})

function onHighlight(payload?: { value: unknown }) {
  if (payload) highlighted.value = String(payload.value)
}

function run(id: string) {
  open.value = false
  emit('select', id)
}

// While an input method composes, Enter, Escape and the arrows are its own: the list does not hear them.
function holdWhileComposing(event: KeyboardEvent) {
  if (isComposing(event)) event.stopPropagation()
}

function clearHistory() {
  emit('clearHistory')
  input.value?.$el.focus()
}
</script>

<template>
  <DialogRoot v-model:open="open">
    <DialogPortal>
      <DialogOverlay class="dialog__backdrop" />
      <DialogContent :key="panelKey" class="dialog__panel command" aria-describedby="">
        <VisuallyHidden as-child>
          <DialogTitle>{{ titleText }}</DialogTitle>
        </VisuallyHidden>
        <!-- The list is always open: the dialog is what opens and closes. The palette ranks the commands. -->
        <ComboboxRoot
          class="command__root"
          :open="true"
          ignore-filter
          :reset-search-term-on-blur="false"
          @highlight="onHighlight"
        >
          <div class="command__search" @keydown.capture="holdWhileComposing">
            <Search :size="16" aria-hidden="true" />
            <ComboboxInput
              ref="input"
              v-model="query"
              class="command__input"
              :placeholder="placeholderText"
              :aria-label="titleText"
              auto-focus
            />
          </div>
          <div
            v-if="filters.length > 1"
            role="group"
            class="command__filters"
            :aria-label="t('controls.commandPalette.filters')"
          >
            <button
              v-for="item in filters"
              :key="item.id"
              type="button"
              class="command__action"
              :aria-pressed="item.id === filter"
              @click="filter = item.id"
            >
              {{ item.label }}
            </button>
          </div>
          <ListboxContent class="command__list">
            <p v-if="!shown.length" class="popup__empty">{{ emptyTextText }}</p>
            <!-- Named by hand: a group added while the palette is open would otherwise go unnamed. -->
            <ComboboxGroup
              v-for="section in sections"
              :key="section.key"
              class="command__group"
              :aria-labelledby="section.label ? `${uid}-${section.key}` : undefined"
            >
              <ComboboxLabel v-if="section.label" :id="`${uid}-${section.key}`" class="popup__label">{{
                section.label
              }}</ComboboxLabel>
              <ComboboxItem
                v-for="item in section.items"
                :key="item.id"
                class="popup__item"
                :value="item.id"
                :text-value="item.label"
                :disabled="item.disabled"
                @select="run(item.id)"
              >
                <component :is="item.icon" v-if="item.icon" :size="15" aria-hidden="true" />
                <span class="command__label">{{ item.label }}</span>
                <template v-if="starred.has(item.id)">
                  <Star :size="14" aria-hidden="true" class="command__star" />
                  <VisuallyHidden>{{ t('controls.commandPalette.favourite') }}</VisuallyHidden>
                </template>
                <span v-if="item.shortcut" class="command__shortcut">
                  <KbdKey v-for="(key, index) in keysOf(item.shortcut)" :key="index">{{ key }}</KbdKey>
                </span>
              </ComboboxItem>
            </ComboboxGroup>
          </ListboxContent>
        </ComboboxRoot>
        <div v-if="favourites || recent" class="command__footer">
          <button
            v-if="favourites && active"
            type="button"
            class="command__action"
            @click="emit('toggleFavourite', active.id)"
          >
            {{
              starred.has(active.id)
                ? t('controls.commandPalette.removeFavourite', { label: active.label })
                : t('controls.commandPalette.addFavourite', { label: active.label })
            }}
          </button>
          <span v-else />
          <button v-if="recent" type="button" class="command__action" :disabled="!hasHistory" @click="clearHistory">
            {{ t('controls.commandPalette.clearHistory') }}
          </button>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<!-- Not scoped: the palette is rendered in a portal. -->
<style>
.command {
  --dialog-width: 560px;

  top: 16%;
  display: flex;
  overflow: hidden;
  max-height: min(460px, 68%);
  flex-direction: column;
  padding: 0;
  transform: translateX(-50%);
}

.command__root {
  display: flex;
  min-height: 0;
  flex: 1;
  flex-direction: column;
}

.command__search {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  padding: 0 14px;
  border-bottom: 1px solid hsl(var(--line));
  color: hsl(var(--icon));
  gap: 10px;
}

.command__input {
  min-width: 0;
  height: 46px;
  flex: 1;
  padding: 0;
  border: 0;
  background: transparent;
  color: hsl(var(--fg));
  font-size: 0.95rem;
  outline: none;
}

/* The search row shows the focus, with the accent under it. */
.command__input:focus-visible {
  outline: none;
}

.command__search:focus-within {
  border-bottom-color: hsl(var(--accent));
}

.command__input::placeholder {
  color: hsl(var(--muted) / 75%);
}

.command__list {
  min-height: 0;
  flex: 1;
  padding: 6px;
  overflow: auto;
}

/* A long catalogue: the rows out of view are not laid out or painted, and keep their place. */
.command__list .popup__item {
  content-visibility: auto;
  contain-intrinsic-size: auto 33px;
}

/* A rule between two groups in view; a group the search empties is hidden. */
.command__group:not([hidden]) ~ .command__group:not([hidden]) {
  padding-top: 6px;
  border-top: 1px solid hsl(var(--line));
  margin-top: 6px;
}

.command__label {
  min-width: 0;
  flex: 1;
}

.command__shortcut {
  display: inline-flex;
  flex: 0 0 auto;
  gap: 4px;
}

.command__star {
  flex: 0 0 auto;
  color: hsl(var(--muted));
}

.command__filters,
.command__footer {
  display: flex;
  flex: 0 0 auto;
  flex-wrap: wrap;
  padding: 6px 8px;
  gap: 4px;
}

.command__filters {
  border-bottom: 1px solid hsl(var(--line));
}

.command__footer {
  justify-content: space-between;
  border-top: 1px solid hsl(var(--line));
}

.command__action {
  padding: 3px 8px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: hsl(var(--muted));
  cursor: pointer;
  font: inherit;
  font-size: 0.8rem;
}

.command__action:hover:not(:disabled),
.command__action[aria-pressed='true'] {
  background: hsl(var(--fg) / 8%);
  color: hsl(var(--fg));
}

.command__action[aria-pressed='true'] {
  font-weight: 600;
}

.command__action:focus-visible {
  outline: 2px solid hsl(var(--accent));
  outline-offset: 1px;
}

.command__action:disabled {
  cursor: default;
  opacity: 0.5;
}
</style>
