<script setup lang="ts">
// A command palette in a dialog: a search box over commands in groups, each with an icon and its
// shortcut keys. Typing narrows the list, also by hidden keywords, and picking a command closes the
// palette.
// After the catalogue of SIGMA-UI (MIT).
import { Search } from '@lucide/vue'
import {
  ComboboxEmpty,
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
import './shared/dialog.css'
import './shared/popup.css'
import { computed } from 'vue'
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

const props = withDefaults(defineProps<{
  groups: CommandGroup[]
  /** Names the palette for a screen reader. */
  title?: string
  placeholder?: string
  /** Shown when no command matches what was typed. */
  emptyText?: string
}>(), {
})

const { t } = useI18n()
const titleText = computed(() => props.title ?? t('controls.commandPalette.title'))
const placeholderText = computed(() => props.placeholder ?? t('controls.commandPalette.placeholder'))
const emptyTextText = computed(() => props.emptyText ?? t('controls.commandPalette.empty'))

const open = defineModel<boolean>('open', { required: true })

const emit = defineEmits<{
  select: [id: string]
}>()

function run(id: string) {
  open.value = false
  emit('select', id)
}
</script>

<template>
  <DialogRoot v-model:open="open">
    <DialogPortal>
      <DialogOverlay class="dialog__backdrop" />
      <DialogContent class="dialog__panel command" aria-describedby="">
        <VisuallyHidden as-child>
          <DialogTitle>{{ titleText }}</DialogTitle>
        </VisuallyHidden>
        <!-- The list is always open: the dialog is what opens and closes. -->
        <ComboboxRoot class="command__root" :open="true">
          <div class="command__search">
            <Search :size="16" aria-hidden="true" />
            <ComboboxInput
              class="command__input"
              :placeholder="placeholderText"
              :aria-label="titleText"
              auto-focus
            />
          </div>
          <ListboxContent class="command__list">
            <ComboboxEmpty class="popup__empty">{{ emptyTextText }}</ComboboxEmpty>
            <ComboboxGroup v-for="(group, index) in groups" :key="index" class="command__group">
              <ComboboxLabel v-if="group.label" class="popup__label">{{ group.label }}</ComboboxLabel>
              <ComboboxItem
                v-for="item in group.items"
                :key="item.id"
                class="popup__item"
                :value="item.id"
                :text-value="`${item.label} ${item.keywords ?? ''}`"
                :disabled="item.disabled"
                @select="run(item.id)"
              >
                <component :is="item.icon" v-if="item.icon" :size="15" aria-hidden="true" />
                <span class="command__label">{{ item.label }}</span>
                <span v-if="item.shortcut" class="command__shortcut">
                  <KbdKey v-for="key in item.shortcut" :key="key">{{ key }}</KbdKey>
                </span>
              </ComboboxItem>
            </ComboboxGroup>
          </ListboxContent>
        </ComboboxRoot>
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
</style>
