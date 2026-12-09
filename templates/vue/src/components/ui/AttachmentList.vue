<script setup lang="ts">
// The files joined to a message: as tiles with a preview, as chips in a line, or as rows with their
// details. A file being sent shows its progress, a failed one its error; each can have a remove
// button (with `removable`).
// After the Attachment of assistant-ui (MIT) and the Attachments of AI Elements and AI Elements Vue (Apache
// 2.0).
import { File, FileArchive, FileCode, FileSpreadsheet, FileText, Film, Image, Music, X } from '@lucide/vue'
import type { Component } from 'vue'
import './shared/agent.css'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

export interface AttachmentItem {
  id: string
  name: string
  /** The media type: "image/png", "application/pdf"… */
  type?: string
  /** The size, written out: "1.2 MB". */
  size?: string
  /** An address the picture can be shown from. */
  url?: string
  /** How far the sending is, from 0 to 1; left out once the file is in. */
  progress?: number
  /** Why the sending failed. */
  error?: string
}

export type AttachmentKind = 'image' | 'video' | 'audio' | 'code' | 'archive' | 'sheet' | 'text' | 'file'

const props = withDefaults(
  defineProps<{
    items: AttachmentItem[]
    /** Tiles with a preview, chips in a line, or rows with details. */
    variant?: 'grid' | 'inline' | 'list'
    /** Shows a button to remove each file. */
    removable?: boolean
    /** Names the list for a screen reader. */
    label?: string
  }>(),
  {
    variant: 'grid',
  },
)

const { t, n } = useI18n()
const labelText = computed(() => props.label ?? t('agents.attachments.label'))

const emit = defineEmits<{
  remove: [id: string]
}>()

const EXTENSIONS: Record<string, AttachmentKind> = {
  png: 'image',
  jpg: 'image',
  jpeg: 'image',
  gif: 'image',
  webp: 'image',
  svg: 'image',
  avif: 'image',
  mp4: 'video',
  mov: 'video',
  webm: 'video',
  mkv: 'video',
  mp3: 'audio',
  wav: 'audio',
  ogg: 'audio',
  flac: 'audio',
  m4a: 'audio',
  ts: 'code',
  tsx: 'code',
  js: 'code',
  jsx: 'code',
  vue: 'code',
  rs: 'code',
  py: 'code',
  go: 'code',
  cs: 'code',
  css: 'code',
  html: 'code',
  json: 'code',
  toml: 'code',
  yaml: 'code',
  yml: 'code',
  sh: 'code',
  zip: 'archive',
  tar: 'archive',
  gz: 'archive',
  '7z': 'archive',
  rar: 'archive',
  csv: 'sheet',
  xlsx: 'sheet',
  xls: 'sheet',
  ods: 'sheet',
  txt: 'text',
  md: 'text',
  pdf: 'text',
  doc: 'text',
  docx: 'text',
  odt: 'text',
  rtf: 'text',
}

const ICONS: Record<AttachmentKind, Component> = {
  image: Image,
  video: Film,
  audio: Music,
  code: FileCode,
  archive: FileArchive,
  sheet: FileSpreadsheet,
  text: FileText,
  file: File,
}

// The ring's radius, for a circumference of 100: the dash is the percentage.
const RING = 100 / (2 * Math.PI)

function extensionOf(name: string) {
  const dot = name.lastIndexOf('.')
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : ''
}

/** What kind of file it is, from its media type, then from its extension. */
function kindOf(file: AttachmentItem): AttachmentKind {
  const type = file.type ?? ''
  if (type.startsWith('image/')) return 'image'
  if (type.startsWith('video/')) return 'video'
  if (type.startsWith('audio/')) return 'audio'
  return EXTENSIONS[extensionOf(file.name)] ?? (type.startsWith('text/') ? 'text' : 'file')
}

function percentOf(file: AttachmentItem) {
  return Math.round(Math.min(Math.max(file.progress ?? 0, 0), 1) * 100)
}

function stateOf(file: AttachmentItem) {
  if (file.error !== undefined) return 'error'
  return file.progress === undefined ? 'ready' : 'sending'
}

function pictureOf(file: AttachmentItem) {
  return kindOf(file) === 'image' ? file.url : undefined
}

function detailsOf(file: AttachmentItem) {
  return [extensionOf(file.name).toUpperCase(), file.size].filter(Boolean).join(' · ')
}
</script>

<template>
  <ul v-if="items.length > 0" class="attachments" :class="`attachments--${variant}`" :aria-label="labelText">
    <li
      v-for="file in items"
      :key="file.id"
      class="attachment"
      :data-state="stateOf(file)"
      :title="variant === 'list' ? undefined : (file.error ?? file.name)"
    >
      <span class="attachment__preview">
        <svg
          v-if="variant === 'inline' && stateOf(file) === 'sending'"
          class="attachment__ring"
          viewBox="0 0 36 36"
          width="14"
          height="14"
          aria-hidden="true"
        >
          <circle class="attachment__ring-track" cx="18" cy="18" :r="RING" />
          <circle
            class="attachment__ring-fill"
            cx="18"
            cy="18"
            :r="RING"
            :stroke-dasharray="`${percentOf(file)} 100`"
          />
        </svg>
        <img v-else-if="pictureOf(file)" class="attachment__picture" :src="pictureOf(file)" alt="" />
        <template v-else>
          <component
            :is="ICONS[kindOf(file)]"
            :size="variant === 'inline' ? 14 : variant === 'list' ? 16 : 20"
            aria-hidden="true"
          />
          <span v-if="variant === 'grid'" class="attachment__extension">{{ extensionOf(file.name) }}</span>
        </template>
        <span v-if="variant === 'grid' && stateOf(file) === 'sending'" class="attachment__veil">
          <svg class="attachment__ring" viewBox="0 0 36 36" width="22" height="22" aria-hidden="true">
            <circle class="attachment__ring-track" cx="18" cy="18" :r="RING" />
            <circle
              class="attachment__ring-fill"
              cx="18"
              cy="18"
              :r="RING"
              :stroke-dasharray="`${percentOf(file)} 100`"
            />
          </svg>
        </span>
      </span>
      <span class="attachment__text">
        <span class="attachment__name">{{ file.name }}</span>
        <template v-if="variant === 'list'">
          <span v-if="file.error !== undefined" class="attachment__detail tone-danger">{{ file.error }}</span>
          <span v-else-if="stateOf(file) === 'sending'" class="attachment__track" aria-hidden="true">
            <span class="attachment__fill" :style="{ width: `${percentOf(file)}%` }" />
          </span>
          <span v-else class="attachment__detail">{{ detailsOf(file) }}</span>
        </template>
      </span>
      <span v-if="variant === 'list' && stateOf(file) === 'sending'" class="attachment__percent" aria-hidden="true">
        {{ n(percentOf(file) / 100, 'percent') }}
      </span>
      <span v-if="stateOf(file) === 'sending'" class="visually-hidden" role="status">
        {{ t('agents.attachments.uploading', { percent: n(percentOf(file) / 100, 'percent') }) }}
      </span>
      <button
        v-if="removable"
        type="button"
        class="attachment__remove"
        :aria-label="t('agents.attachments.remove', { name: file.name })"
        :title="t('agents.attachments.remove', { name: file.name })"
        @click="emit('remove', file.id)"
      >
        <X :size="12" aria-hidden="true" />
      </button>
    </li>
  </ul>
</template>

<style scoped>
.attachments {
  display: flex;
  flex-wrap: wrap;
  padding: 0;
  margin: 0;
  gap: 8px;
  list-style: none;
}

.attachments--grid {
  padding-top: 6px;
  gap: 12px;
}

.attachments--list {
  display: grid;
  gap: 6px;
  grid-template-columns: minmax(0, 1fr);
}

.attachment {
  position: relative;
  font-size: 0.75rem;
}

.attachment__preview {
  position: relative;
  display: flex;
  overflow: hidden;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  color: hsl(var(--muted));
}

.attachment__picture {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.attachment__name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.attachment__remove {
  display: flex;
  width: 20px;
  height: 20px;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: hsl(var(--muted));
}

.attachment__remove:hover {
  background: hsl(var(--fg) / 10%);
  color: hsl(var(--fg));
}

.attachment__ring {
  flex: 0 0 auto;
  transform: rotate(-90deg);
}

.attachment__ring-track,
.attachment__ring-fill {
  fill: none;
  stroke-width: 4;
}

.attachment__ring-track {
  stroke: hsl(var(--fg) / 14%);
}

.attachment__ring-fill {
  stroke: hsl(var(--accent));
  stroke-linecap: round;
  transition: stroke-dasharray 0.2s ease-out;
}

/* Tiles. */
.attachments--grid .attachment {
  display: grid;
  width: 80px;
  gap: 4px;
  grid-template-columns: minmax(0, 1fr);
}

.attachments--grid .attachment__preview {
  width: 80px;
  height: 80px;
  flex-direction: column;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius);
  background: hsl(var(--fg) / 6%);
  gap: 4px;
}

.attachments--grid .attachment[data-state='error'] .attachment__preview {
  border-color: hsl(var(--danger) / 60%);
}

.attachment__extension {
  font-size: 0.65rem;
  font-weight: 500;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.attachment__veil {
  position: absolute;
  display: flex;
  align-items: center;
  justify-content: center;
  background: hsl(var(--bg) / 70%);
  inset: 0;
}

.attachments--grid .attachment__text {
  display: grid;
  color: hsl(var(--muted));
  font-size: 0.7rem;
  grid-template-columns: minmax(0, 1fr);
  text-align: center;
}

.attachments--grid .attachment[data-state='error'] .attachment__text {
  color: color-mix(in srgb, hsl(var(--danger)) 62%, hsl(var(--fg)));
}

.attachments--grid .attachment__remove {
  position: absolute;
  top: -6px;
  right: -6px;
  border: 1px solid hsl(var(--line));
  background: hsl(var(--panel));
  box-shadow: 0 1px 2px hsl(0deg 0% 0% / 15%);
  opacity: 0;
}

.attachments--grid .attachment:hover .attachment__remove,
.attachments--grid .attachment:focus-within .attachment__remove {
  opacity: 1;
}

@media (pointer: coarse) {
  .attachments--grid .attachment__remove {
    opacity: 1;
  }
}

/* Chips. */
.attachments--inline .attachment {
  display: flex;
  max-width: 208px;
  height: 28px;
  align-items: center;
  padding: 0 4px 0 6px;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius-sm);
  background: hsl(var(--panel) / var(--panel-alpha));
  gap: 6px;
}

.attachments--inline .attachment[data-state='error'] {
  border-color: hsl(var(--danger) / 50%);
  color: color-mix(in srgb, hsl(var(--danger)) 62%, hsl(var(--fg)));
}

.attachments--inline .attachment__picture {
  width: 16px;
  height: 16px;
  border-radius: 3px;
}

.attachments--inline .attachment__text {
  display: grid;
  min-width: 0;
  flex: 1;
  grid-template-columns: minmax(0, 1fr);
}

/* Without its button, the chip keeps the same room at both ends. */
.attachments--inline .attachment:not(:has(.attachment__remove)) {
  padding-right: 8px;
}

/* Rows. */
.attachments--list .attachment {
  display: grid;
  align-items: center;
  padding: 8px;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius);
  background: hsl(var(--panel) / var(--panel-alpha));
  column-gap: 12px;
  font-size: 0.86rem;
  grid-template-columns: auto minmax(0, 1fr) auto auto;
}

.attachments--list .attachment[data-state='error'] {
  border-color: hsl(var(--danger) / 50%);
}

.attachments--list .attachment__preview {
  width: 36px;
  height: 36px;
  border-radius: var(--radius-sm);
  background: hsl(var(--fg) / 7%);
}

.attachments--list .attachment__text {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
}

.attachments--list .attachment__name {
  font-weight: 500;
}

.attachment__detail {
  overflow: hidden;
  color: hsl(var(--muted));
  font-size: 0.75rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.attachment__track {
  overflow: hidden;
  height: 4px;
  border-radius: 999px;
  margin: 6px 0 4px;
  background: hsl(var(--fg) / 10%);
}

.attachment__fill {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: hsl(var(--accent));
  transition: width 0.2s ease-out;
}

.attachment__percent {
  color: hsl(var(--muted));
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
}

.attachments--list .attachment__remove {
  grid-column: 4;
}

@media (prefers-reduced-motion: reduce) {
  .attachment__ring-fill,
  .attachment__fill {
    transition: none;
  }
}
</style>
