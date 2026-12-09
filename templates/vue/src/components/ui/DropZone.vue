<script setup lang="ts">
// An area to drop files on, which also opens the file picker with a click, Enter or Space. It lights
// up while files are dragged over it and gives every file with its `files` event: a queue of uploads
// (shared/uploads.ts) says which it refuses and why, and UploadList shows them.
import { Upload } from '@lucide/vue'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const props = withDefaults(
  defineProps<{
    /** What the file picker offers, as the `accept` of a file input: ".pdf", "image/*". Dropped files all come. */
    accept?: string[]
    /** Several files at once; without it, the first one alone. */
    multiple?: boolean
    disabled?: boolean
    /** What is taken, in words: "Images or PDF, up to 2 MB each". */
    hint?: string
  }>(),
  {
    multiple: true,
    disabled: false,
  },
)

const emit = defineEmits<{
  files: [files: File[]]
}>()

const { t } = useI18n()
const input = ref<HTMLInputElement | null>(null)
const over = ref(false)
// The pointer enters a child of the area before it leaves the area itself: count both.
let depth = 0

const acceptText = computed(() => props.accept?.join(','))

/** A drag the area answers: one that carries files, while it is enabled. */
function taken(event: DragEvent): boolean {
  return !props.disabled && (event.dataTransfer?.types.includes('Files') ?? false)
}

function take(list: FileList | null | undefined) {
  const files = [...(list ?? [])]
  if (files.length > 0) emit('files', props.multiple ? files : files.slice(0, 1))
}

function open() {
  if (!props.disabled) input.value?.click()
}

function onEnter(event: DragEvent) {
  if (!taken(event)) return
  event.preventDefault()
  depth += 1
  over.value = true
}

function onOver(event: DragEvent) {
  if (!taken(event)) return
  event.preventDefault()
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy'
}

function onLeave(event: DragEvent) {
  if (!taken(event)) return
  depth = Math.max(0, depth - 1)
  if (depth === 0) over.value = false
}

function onDrop(event: DragEvent) {
  if (!taken(event)) return
  event.preventDefault()
  depth = 0
  over.value = false
  take(event.dataTransfer?.files)
}

function onChange(event: Event) {
  const field = event.target as HTMLInputElement
  take(field.files)
  // The same file can be chosen again.
  field.value = ''
}
</script>

<template>
  <div
    class="dropzone"
    :class="{ 'dropzone--over': over }"
    role="button"
    :tabindex="disabled ? -1 : 0"
    :aria-disabled="disabled || undefined"
    @click="open"
    @keydown.enter.prevent="open"
    @keydown.space.prevent="open"
    @dragenter="onEnter"
    @dragover="onOver"
    @dragleave="onLeave"
    @drop="onDrop"
  >
    <Upload :size="20" aria-hidden="true" class="dropzone__icon" />
    <span class="dropzone__prompt">{{ over ? t('controls.dropzone.release') : t('controls.dropzone.prompt') }}</span>
    <span v-if="hint" class="dropzone__hint">{{ hint }}</span>
    <!-- The click the area gives the picker must not come back to the area. -->
    <input
      ref="input"
      type="file"
      hidden
      tabindex="-1"
      :multiple="multiple"
      :disabled="disabled"
      :accept="acceptText"
      @click.stop
      @change="onChange"
    />
  </div>
</template>

<style scoped>
.dropzone {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px 16px;
  border: 1px dashed hsl(var(--line));
  border-radius: var(--radius);
  cursor: pointer;
  font-size: 0.88rem;
  gap: 6px;
  outline: none;
  text-align: center;
  transition:
    background 0.15s ease-out,
    border-color 0.15s ease-out;
}

.dropzone:hover {
  background: hsl(var(--fg) / 4%);
}

.dropzone:focus-visible {
  border-color: hsl(var(--accent));
  box-shadow: 0 0 0 3px hsl(var(--accent) / 25%);
}

.dropzone--over {
  border-color: hsl(var(--accent));
  background: hsl(var(--accent) / 8%);
}

.dropzone[aria-disabled='true'] {
  background: transparent;
  cursor: not-allowed;
  opacity: 0.5;
}

.dropzone__icon {
  color: hsl(var(--muted));
}

.dropzone__prompt {
  font-weight: 500;
}

.dropzone__hint {
  color: hsl(var(--muted));
  font-size: 0.78rem;
}
</style>
