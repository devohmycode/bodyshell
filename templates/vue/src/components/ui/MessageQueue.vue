<script setup lang="ts">
// The messages typed while a reply was still being written, waiting in the order they will be sent:
// each can be sent at once, taken back into the input or dropped. The list folds under its title and
// is not drawn when empty.
// After the Message queue of assistant-ui (MIT) and the Queue of AI Elements and AI Elements Vue (Apache 2.0).
import { ChevronDown, CornerDownRight, ListEnd, Paperclip, Pencil, X } from '@lucide/vue'
import { CollapsibleContent, CollapsibleRoot, CollapsibleTrigger } from 'reka-ui'
import { useI18n } from 'vue-i18n'
import './shared/agent.css'

export interface QueuedMessage {
  id: string
  text: string
  /** How many files go with the message. */
  attachments?: number
}

defineProps<{
  /** The messages waiting, in the order they will be sent. */
  items: QueuedMessage[]
  /** Shows a button to send a message without waiting for its turn. */
  sendable?: boolean
  /** Shows a button to take a message back into the input. */
  editable?: boolean
}>()

const { t } = useI18n()

const emit = defineEmits<{
  sendNow: [id: string]
  edit: [id: string]
  remove: [id: string]
}>()

const open = defineModel<boolean>('open', { default: true })

</script>

<template>
  <CollapsibleRoot v-if="items.length > 0" v-model:open="open" class="queue">
    <CollapsibleTrigger class="queue__trigger">
      <ListEnd :size="14" aria-hidden="true" />
      <span class="queue__title">{{ t('agents.queue.title', items.length) }}</span>
      <ChevronDown class="fold-chevron" :size="14" aria-hidden="true" />
    </CollapsibleTrigger>
    <CollapsibleContent class="fold">
      <ol class="queue__list">
        <li v-for="(item, index) in items" :key="item.id" class="queue__item">
          <span class="queue__rank" aria-hidden="true">{{ index + 1 }}</span>
          <span class="queue__body">
            <span class="queue__text">{{ item.text }}</span>
            <span v-if="item.attachments" class="queue__files">
              <Paperclip :size="12" aria-hidden="true" />
              {{ t('agents.queue.attachments', item.attachments) }}
            </span>
          </span>
          <span class="queue__actions">
            <button
              v-if="sendable"
              type="button"
              class="icon-btn"
              :aria-label="t('agents.queue.sendNow')"
              :title="t('agents.queue.sendNow')"
              @click="emit('sendNow', item.id)"
            >
              <CornerDownRight :size="13" aria-hidden="true" />
            </button>
            <button
              v-if="editable"
              type="button"
              class="icon-btn"
              :aria-label="t('agents.queue.edit')"
              :title="t('agents.queue.edit')"
              @click="emit('edit', item.id)"
            >
              <Pencil :size="13" aria-hidden="true" />
            </button>
            <button
              type="button"
              class="icon-btn"
              :aria-label="t('agents.queue.remove')"
              :title="t('agents.queue.remove')"
              @click="emit('remove', item.id)"
            >
              <X :size="13" aria-hidden="true" />
            </button>
          </span>
        </li>
      </ol>
    </CollapsibleContent>
  </CollapsibleRoot>
</template>

<style scoped>
.queue {
  display: grid;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius-lg);
  background: hsl(var(--panel) / var(--panel-alpha));
  font-size: 0.88rem;
  grid-template-columns: minmax(0, 1fr);
}

.queue__trigger {
  display: flex;
  width: 100%;
  align-items: center;
  padding: 8px 12px;
  border: 0;
  border-radius: var(--radius-lg);
  background: transparent;
  color: hsl(var(--muted));
  gap: 8px;
  text-align: start;
}

.queue__trigger:hover {
  color: hsl(var(--fg));
}

.queue__trigger:focus-visible {
  outline-offset: -2px;
}

.queue__title {
  overflow: hidden;
  min-width: 0;
  flex: 1;
  font-size: 0.75rem;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.queue__list {
  display: grid;
  padding: 4px;
  border-top: 1px solid hsl(var(--line));
  margin: 0;
  gap: 1px;
  grid-template-columns: minmax(0, 1fr);
  list-style: none;
}

.queue__item {
  display: grid;
  align-items: start;
  padding: 6px;
  border-radius: var(--radius);
  column-gap: 6px;
  grid-template-columns: 20px minmax(0, 1fr) auto;
}

.queue__item:hover {
  background: hsl(var(--fg) / 5%);
}

.queue__rank {
  padding-top: 2px;
  color: hsl(var(--muted));
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
  text-align: center;
}

.queue__body {
  display: grid;
  gap: 2px;
  grid-template-columns: minmax(0, 1fr);
}

.queue__text {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  overflow-wrap: anywhere;
}

.queue__files {
  display: flex;
  align-items: center;
  color: hsl(var(--muted));
  font-size: 0.75rem;
  gap: 4px;
}

.queue__actions {
  display: flex;
  align-items: center;
}
</style>
