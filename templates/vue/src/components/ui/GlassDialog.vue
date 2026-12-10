<script setup lang="ts">
// A dialog of liquid glass on a GlassStage: a glass button opens a pane of frosted glass over the stage. The
// pane rises a little past its size, then settles, while the stage dims behind it and the button fades out.
// Escape and a press outside ask to close it; focus stays in the pane while it is open, and goes back to the
// button after. A button marked `data-glass-close` lets in the soft light of a choice where it is pressed.
// The pane and the dim cover the stage: put the dialog straight in its GlassStage. Values from the
// liquid-glass kit (glass-dialog.tsx, the Card's glass).
import { onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { useGlassStage } from './GlassStage.vue'
import { DialogPart } from './shared/glass/parts/dialog'

withDefaults(
  defineProps<{
    /** The button's accessible name, when what it shows is not text. */
    triggerLabel?: string
    title: string
    description?: string
  }>(),
  {
    triggerLabel: undefined,
    description: undefined,
  },
)

/** Whether the pane is open (v-model:open). */
const open = defineModel<boolean>('open', { required: true })

defineSlots<{
  /** What the glass button that opens it shows: an icon and a label (a GlassSwap changes it letter by letter). */
  trigger?: () => unknown
  /** The pane's content, under its title: mark the buttons that close it `data-glass-close`. */
  default?: () => unknown
}>()

// What the page sets on the component goes to the pane.
defineOptions({ inheritAttrs: false })

const stage = useGlassStage()
const trigger = ref<HTMLButtonElement | null>(null)
const wrap = ref<HTMLSpanElement | null>(null)
const pane = ref<HTMLDivElement | null>(null)
const dim = ref<HTMLDivElement | null>(null)
const id = useId()
let part: DialogPart | null = null
let remove = () => {}

onMounted(() => {
  if (!trigger.value || !wrap.value || !pane.value || !dim.value) return
  part = new DialogPart(stage, { trigger: trigger.value, wrap: wrap.value, pane: pane.value, dim: dim.value })
  part.onClose = () => {
    open.value = false
  }
  remove = stage.add(part)
  if (open.value) part.show()
})

onBeforeUnmount(() => {
  remove()
  part?.dispose()
  part = null
})

// Once the page has rendered what the pane holds, so its first field takes the focus.
watch(
  open,
  (now) => {
    if (now) part?.show()
    else part?.hide()
  },
  { flush: 'post' },
)
</script>

<template>
  <span ref="wrap" class="glass-dialog__wrap" data-glass-skip="">
    <button
      ref="trigger"
      type="button"
      class="glass-dialog__trigger"
      aria-haspopup="dialog"
      :aria-expanded="open"
      :aria-label="triggerLabel"
      data-slot="glass-dialog-trigger"
      @click="open = true"
    >
      <slot name="trigger" />
    </button>
  </span>
  <div ref="dim" class="glass-dialog__dim" hidden data-glass-skip="" aria-hidden="true" />
  <div
    v-bind="$attrs"
    ref="pane"
    class="glass-dialog"
    hidden
    role="dialog"
    aria-modal="true"
    :aria-labelledby="`${id}-title`"
    :aria-describedby="description === undefined ? undefined : `${id}-description`"
    data-slot="glass-dialog"
    data-glass-skip=""
  >
    <h2 :id="`${id}-title`" class="glass-dialog__title">{{ title }}</h2>
    <p v-if="description !== undefined" :id="`${id}-description`" class="glass-dialog__description">
      {{ description }}
    </p>
    <slot />
  </div>
</template>

<style scoped>
.glass-dialog__wrap {
  position: relative;
  z-index: 2;
  display: inline-block;
  flex-shrink: 0;
}

.glass-dialog__trigger {
  display: inline-flex;
  height: 48px;
  align-items: center;
  padding: 0 20px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: hsl(var(--fg));
  cursor: pointer;
  font-size: 15px;
  font-weight: 600;
  gap: 8px;
  line-height: 1;
  outline: none;
  touch-action: none;
  transform-origin: center;
}

.glass-dialog__trigger:focus-visible {
  outline: 2px solid hsl(var(--accent) / 70%);
  outline-offset: 2px;
}

.glass-dialog__trigger :deep(svg) {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}

[data-glass='css'] .glass-dialog__trigger {
  background: hsl(var(--bg) / 60%);
  box-shadow: 0 0 0 1px hsl(var(--fg) / 10%);
}

[data-glass='wait'] .glass-dialog__trigger {
  background: hsl(var(--bg) / 60%);
}

.glass-dialog__dim {
  position: absolute;
  background: hsl(0 0% 0% / 30%);
  inset: 0;
}

.glass-dialog {
  position: absolute;
  z-index: 2;
  display: flex;
  width: min(360px, 100% - 32px);
  height: fit-content;
  flex-direction: column;
  padding: 23px 22px 14px;
  margin: auto;
  border-radius: 38px;
  box-shadow:
    0 16.5px 36px hsl(0 0% 0% / 8%),
    0 26.4px 55.9px hsl(0 0% 0% / 8%),
    0 28px 70px hsl(0 0% 0% / 16%);
  color: hsl(var(--fg));
  font-size: 15px;
  gap: 16px;
  inset: 0;
  line-height: 1.25rem;
}

.glass-dialog__dim[hidden],
.glass-dialog[hidden] {
  display: none;
}

[data-glass='css'] .glass-dialog {
  backdrop-filter: blur(10px);
  background: hsl(var(--bg) / 60%);
}

[data-glass='wait'] .glass-dialog {
  background: hsl(var(--bg) / 85%);
}

.glass-dialog__title {
  margin: 0;
  font-size: 17px;
  font-weight: 600;
  line-height: 22px;
}

.glass-dialog__description {
  margin: -10px 0 0;
  color: hsl(var(--muted));
}
</style>
