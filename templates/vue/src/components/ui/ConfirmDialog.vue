<script setup lang="ts">
// A dialog that asks before an action that cannot be undone: a title, a line, any content, and a
// cancel and a confirm button, the confirm in red with `danger`. It wants an answer: a click
// outside does not close it.
// After the catalogue of SIGMA-UI (MIT).
import {
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogOverlay,
  AlertDialogPortal,
  AlertDialogRoot,
  AlertDialogTitle,
} from 'reka-ui'
import AppButton from '@/components/ui/AppButton.vue'
import { useDialogKey } from './shared/use-dialog-key'
import './shared/dialog.css'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const props = withDefaults(
  defineProps<{
    title: string
    description?: string
    confirmLabel?: string
    cancelLabel?: string
    /** The action cannot be undone: the confirm button takes the danger colour. */
    danger?: boolean
  }>(),
  {},
)

const { t } = useI18n()
const confirmLabelText = computed(() => props.confirmLabel ?? t('common.confirm'))
const cancelLabelText = computed(() => props.cancelLabel ?? t('common.cancel'))

const open = defineModel<boolean>('open', { required: true })
const panelKey = useDialogKey(open)

const emit = defineEmits<{
  confirm: []
  cancel: []
}>()
</script>

<template>
  <!-- Unlike a dialog, this one does not close on a click outside: it asks for an answer. -->
  <AlertDialogRoot v-model:open="open">
    <AlertDialogPortal>
      <AlertDialogOverlay class="dialog__backdrop" />
      <AlertDialogContent
        :key="panelKey"
        class="dialog__panel"
        :style="{ '--dialog-width': '420px' }"
        :aria-describedby="description ? undefined : ''"
      >
        <AlertDialogTitle class="dialog__title">{{ title }}</AlertDialogTitle>
        <AlertDialogDescription v-if="description" class="dialog__description">
          {{ description }}
        </AlertDialogDescription>
        <div v-if="$slots.default" class="dialog__body">
          <slot />
        </div>
        <footer class="dialog__footer">
          <AlertDialogCancel as-child>
            <AppButton variant="ghost" @click="emit('cancel')">{{ cancelLabelText }}</AppButton>
          </AlertDialogCancel>
          <AlertDialogAction as-child>
            <AppButton :variant="danger ? 'danger' : 'primary'" @click="emit('confirm')">
              {{ confirmLabelText }}
            </AppButton>
          </AlertDialogAction>
        </footer>
      </AlertDialogContent>
    </AlertDialogPortal>
  </AlertDialogRoot>
</template>
