<script setup lang="ts">
// A panel that slides over the page from the right, the left, the top or the bottom: a title, a
// close button, a line of description, the content and a footer. It shuts on Escape or a click
// outside.
// After the catalogue of SIGMA-UI (MIT).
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

withDefaults(
  defineProps<{
    title: string
    description?: string
    /** The edge of the window the panel slides from. */
    side?: 'right' | 'left' | 'top' | 'bottom'
    /** Any CSS length: the width of a side panel, the height of a top or bottom one. */
    size?: string
  }>(),
  {
    side: 'right',
    size: '380px',
  },
)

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
        class="sheet"
        :class="`sheet--${side}`"
        :style="{ '--sheet-size': size }"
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
        <div class="dialog__body sheet__body">
          <slot />
        </div>
        <footer v-if="$slots.footer" class="dialog__footer">
          <slot name="footer" />
        </footer>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<!-- Not scoped: the panel is rendered in a portal. -->
<style>
.sheet {
  position: fixed;
  z-index: 41;
  display: flex;
  flex-direction: column;
  padding: 18px;
  backdrop-filter: blur(24px);
  background: hsl(var(--panel) / 92%);
  box-shadow: var(--shadow);
  color: hsl(var(--fg));
}

.sheet__body {
  min-height: 0;
  flex: 1;
  overflow: auto;
}

.sheet--right,
.sheet--left {
  top: 0;
  bottom: 0;
  width: min(var(--sheet-size), calc(100% - 32px));
}

.sheet--right {
  right: 0;
  border-left: 1px solid hsl(var(--line));
  --sheet-from: translateX(100%);
}

.sheet--left {
  left: 0;
  border-right: 1px solid hsl(var(--line));
  --sheet-from: translateX(-100%);
}

.sheet--top,
.sheet--bottom {
  right: 0;
  left: 0;
  height: min(var(--sheet-size), calc(100% - 32px));
}

.sheet--top {
  top: 0;
  border-bottom: 1px solid hsl(var(--line));
  --sheet-from: translateY(-100%);
}

.sheet--bottom {
  bottom: 0;
  border-top: 1px solid hsl(var(--line));
  --sheet-from: translateY(100%);
}

.sheet[data-state='open'] {
  animation: sheet-in 200ms cubic-bezier(0.16, 1, 0.3, 1);
}

.sheet[data-state='closed'] {
  pointer-events: none;
  animation: sheet-out 150ms ease-in;
}

@keyframes sheet-in {
  from {
    transform: var(--sheet-from);
  }
}

@keyframes sheet-out {
  to {
    transform: var(--sheet-from);
  }
}

@media (prefers-reduced-motion: reduce) {
  .sheet[data-state='closed'] {
    animation-duration: 0s;
  }

  .sheet[data-state='open'] {
    animation: none;
  }
}
</style>
