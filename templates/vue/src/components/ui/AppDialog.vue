<script setup lang="ts">
// A dialog over the page: a title with a close button, an optional line under it, the content and an
// optional footer for the buttons. Its width can be set.
import { X } from '@lucide/vue'
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
} from 'reka-ui'
import { useI18n } from 'vue-i18n'
import { useDialogKey } from './shared/use-dialog-key'
import './shared/dialog.css'

defineProps<{
  title: string
  description?: string
  width?: string
}>()

const { t } = useI18n()

const open = defineModel<boolean>('open', { required: true })
const panelKey = useDialogKey(open)
</script>

<template>
  <DialogRoot v-model:open="open">
    <DialogPortal>
      <DialogOverlay class="dialog__backdrop" />
      <DialogContent
        :key="panelKey"
        class="dialog__panel"
        :style="{ '--dialog-width': width ?? '520px' }"
        :aria-describedby="description ? undefined : ''"
      >
        <header class="dialog__header">
          <DialogTitle class="dialog__title">{{ title }}</DialogTitle>
          <DialogClose class="icon-button" :aria-label="t('common.close')">
            <X :size="16" />
          </DialogClose>
        </header>
        <DialogDescription v-if="description" class="dialog__description">
          {{ description }}
        </DialogDescription>
        <div class="dialog__body">
          <slot />
        </div>
        <footer v-if="$slots.footer" class="dialog__footer">
          <slot name="footer" />
        </footer>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
