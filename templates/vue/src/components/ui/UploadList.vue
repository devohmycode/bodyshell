<script setup lang="ts">
// The list of files being uploaded, each with its size, where it stands and its actions. A file
// waits, is being sent (a bar says how far), is sent, failed, was stopped, or is refused, with the
// reason; it can be stopped, sent again or taken off the list. The files come from a queue of
// uploads (shared/uploads.ts), which `useUploads` keeps for a component.
import { Check, CircleAlert, File, RotateCw, X } from '@lucide/vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/ui/AppButton.vue'
import ProgressBar from '@/components/ui/ProgressBar.vue'
import { formatBytes, type UploadItem } from './shared/uploads'

defineProps<{
  items: UploadItem[]
}>()

const emit = defineEmits<{
  /** Stops a file that waits or is being sent. */
  cancel: [id: string]
  /** Sends again a file that failed or was stopped. */
  retry: [id: string]
  /** Takes off the list a file that is no longer waiting or being sent. */
  remove: [id: string]
}>()

const { t, n, locale } = useI18n()

const size = (bytes: number) => formatBytes(bytes, locale.value)
const percentOf = (item: UploadItem) => Math.round(item.progress * 100)
/** The sending under way, in words: "Uploading: 40%". */
const sendingText = (item: UploadItem) =>
  t('controls.uploads.sending', { percent: n(percentOf(item) / 100, 'percent') })
const isWrong = (item: UploadItem) => item.state === 'failed' || item.state === 'refused'
const isActive = (item: UploadItem) => item.state === 'queued' || item.state === 'sending'
const iconOf = (item: UploadItem) => (item.state === 'done' ? Check : isWrong(item) ? CircleAlert : File)

/** Where a file stands, in words. */
function statusOf(item: UploadItem): string {
  if (item.state === 'queued') return t('controls.uploads.queued')
  if (item.state === 'sending') return sendingText(item)
  if (item.state === 'done') return t('controls.uploads.done')
  if (item.state === 'failed') {
    return item.error === undefined
      ? t('controls.uploads.failed')
      : t('controls.uploads.failedBecause', { reason: item.error })
  }
  if (item.state === 'canceled') return t('controls.uploads.canceled')
  if (item.refusal === 'size' && item.limit !== undefined)
    return t('controls.uploads.refusedSize', { max: size(item.limit) })
  if (item.refusal === 'count' && item.limit !== undefined)
    return t('controls.uploads.refusedCount', { max: item.limit }, item.limit)
  return t('controls.uploads.refusedType')
}
</script>

<script lang="ts">
// The queue of a component: the registry carries it with the list.
export { useUploads } from './shared/use-uploads'
</script>

<template>
  <ul v-if="items.length > 0" class="uploads" :aria-label="t('controls.uploads.list')">
    <li v-for="item in items" :key="item.id" class="upload" :data-state="item.state">
      <component :is="iconOf(item)" :size="16" aria-hidden="true" class="upload__icon" />
      <div class="upload__body">
        <span class="upload__name" :title="item.name">{{ item.name }}</span>
        <span class="upload__status">{{ size(item.size) }} · {{ statusOf(item) }}</span>
        <ProgressBar
          v-if="item.state === 'sending'"
          class="upload__bar"
          :model-value="percentOf(item)"
          :label="sendingText(item)"
        />
      </div>
      <div class="upload__actions">
        <AppButton
          v-if="item.state === 'failed' || item.state === 'canceled'"
          variant="ghost"
          size="icon"
          :aria-label="t('controls.uploads.retry', { name: item.name })"
          @click="emit('retry', item.id)"
        >
          <RotateCw :size="15" />
        </AppButton>
        <AppButton
          variant="ghost"
          size="icon"
          :aria-label="
            isActive(item)
              ? t('controls.uploads.cancel', { name: item.name })
              : t('controls.uploads.remove', { name: item.name })
          "
          @click="isActive(item) ? emit('cancel', item.id) : emit('remove', item.id)"
        >
          <X :size="15" />
        </AppButton>
      </div>
    </li>
  </ul>
</template>

<style scoped>
.uploads {
  display: grid;
  margin: 0;
  padding: 0;
  gap: 6px;
  list-style: none;
}

.upload {
  display: flex;
  align-items: center;
  padding: 8px 12px;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius);
  background: hsl(var(--panel) / 60%);
  font-size: 0.88rem;
  gap: 12px;
}

.upload__icon {
  flex: 0 0 auto;
  color: hsl(var(--muted));
}

.upload[data-state='done'] .upload__icon {
  color: hsl(var(--success));
}

.upload[data-state='failed'] .upload__icon,
.upload[data-state='refused'] .upload__icon,
.upload[data-state='failed'] .upload__status,
.upload[data-state='refused'] .upload__status {
  color: hsl(var(--danger));
}

.upload__body {
  display: grid;
  flex: 1;
  min-width: 0;
  gap: 2px;
}

.upload__name,
.upload__status {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.upload__name {
  font-weight: 500;
}

.upload__status {
  color: hsl(var(--muted));
  font-size: 0.76rem;
}

.upload__bar {
  margin-top: 4px;
}

.upload__actions {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 2px;
}
</style>
