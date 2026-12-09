<script setup lang="ts">
// A small panel that opens beside the element pressed, on any side and aligned to its start, centre
// or end. It closes on a press outside, on Escape, or from its own content.
// After the catalogue of SIGMA-UI (MIT).
import { PopoverContent, PopoverPortal, PopoverRoot, PopoverTrigger } from 'reka-ui'
import './shared/popup.css'

withDefaults(
  defineProps<{
    side?: 'top' | 'right' | 'bottom' | 'left'
    align?: 'start' | 'center' | 'end'
    /** Any CSS length; the content sets the width without one. */
    width?: string
  }>(),
  {
    side: 'bottom',
    align: 'center',
  },
)

const open = defineModel<boolean>('open', { default: false })

const emit = defineEmits<{
  /** The popover is open and about to move the focus into its content: prevent the event to place the focus yourself. */
  openAutoFocus: [event: Event]
  /** The popover has closed and is about to give the focus back to what opened it: prevent the event to place it yourself. */
  closeAutoFocus: [event: Event]
}>()
</script>

<template>
  <PopoverRoot v-model:open="open">
    <!-- The default slot is the element that opens the popover. -->
    <PopoverTrigger as-child>
      <slot />
    </PopoverTrigger>
    <PopoverPortal>
      <PopoverContent
        class="popup popup--panel popover"
        :side="side"
        :align="align"
        :side-offset="6"
        :style="{ width }"
        @open-auto-focus="emit('openAutoFocus', $event)"
        @close-auto-focus="emit('closeAutoFocus', $event)"
      >
        <slot
          name="content"
          :close="
            () => {
              open = false
            }
          "
        />
      </PopoverContent>
    </PopoverPortal>
  </PopoverRoot>
</template>

<!-- Not scoped: the popover is rendered in a portal. -->
<style>
.popover {
  max-width: min(360px, calc(100vw - 16px));
}

.popover:focus-visible {
  outline: 2px solid hsl(var(--accent) / 70%);
  outline-offset: 2px;
}
</style>
