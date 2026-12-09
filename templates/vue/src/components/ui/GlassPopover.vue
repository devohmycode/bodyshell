<script setup lang="ts">
// A popover of liquid glass on a GlassStage: its button lets go of its label and its glass grows up into the
// popover, then folds back. A button marked `data-glass-close` inside it closes it (its own click does the
// rest); so do Escape, Tab out of it and a press outside. Values from the liquid-glass kit (glass-popup.tsx,
// its MORPH).
import { onBeforeUnmount, onMounted, ref, useId } from 'vue'
import { useGlassStage } from './GlassStage.vue'
import { MorphPopup } from './shared/glass/popup'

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

const emit = defineEmits<{
  /** Told when it opens or closes. */
  openChange: [open: boolean]
}>()

defineSlots<{
  /** What the glass button shows: an icon and its label (a GlassSwap comes back letter by letter). */
  trigger?: () => unknown
  /** The popover's content: mark the buttons that close it `data-glass-close`. */
  default?: () => unknown
}>()

const stage = useGlassStage()
const root = ref<HTMLDivElement | null>(null)
const trigger = ref<HTMLButtonElement | null>(null)
const wrap = ref<HTMLSpanElement | null>(null)
const shadow = ref<HTMLSpanElement | null>(null)
const panel = ref<HTMLDivElement | null>(null)
const list = ref<HTMLDivElement | null>(null)
const id = useId()
let part: MorphPopup | null = null
let remove = () => {}

onMounted(() => {
  if (!root.value || !trigger.value || !wrap.value || !panel.value || !list.value) return
  const elements = {
    root: root.value,
    trigger: trigger.value,
    wrap: wrap.value,
    panel: panel.value,
    list: list.value,
    shadow: shadow.value,
  }
  part = new MorphPopup(stage, elements, -1, 26)
  part.onOpenChange = (open) => emit('openChange', open)
  remove = stage.add(part)
})

onBeforeUnmount(() => {
  remove()
  part?.dispose()
  part = null
})
</script>

<template>
  <div ref="root" class="glass-popover" data-slot="glass-popover" data-glass-skip="">
    <span ref="wrap" class="glass-popover__wrap">
      <button
        ref="trigger"
        type="button"
        class="glass-popover__trigger"
        aria-haspopup="dialog"
        aria-expanded="false"
        :aria-controls="`${id}-panel`"
        :aria-label="triggerLabel"
      >
        <slot name="trigger" />
      </button>
    </span>
    <span ref="shadow" class="glass-popover__shadow" aria-hidden="true" />
    <div
      :id="`${id}-panel`"
      ref="panel"
      class="glass-popover__panel"
      role="dialog"
      :aria-labelledby="`${id}-title`"
      :aria-describedby="description === undefined ? undefined : `${id}-description`"
      hidden
    >
      <div ref="list" class="glass-popover__body">
        <h2 :id="`${id}-title`" class="glass-popover__title">{{ title }}</h2>
        <p v-if="description !== undefined" :id="`${id}-description`" class="glass-popover__description">
          {{ description }}
        </p>
        <slot />
      </div>
    </div>
  </div>
</template>

<style scoped>
.glass-popover {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.glass-popover__wrap {
  display: block;
}

.glass-popover__trigger {
  display: inline-flex;
  height: 48px;
  align-items: center;
  justify-content: center;
  padding: 0 20px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: hsl(var(--fg));
  cursor: pointer;
  font-size: 15px;
  font-weight: 500;
  gap: 8px;
  line-height: 1;
  outline: none;
  touch-action: none;
  transform-origin: center;
  white-space: nowrap;
}

.glass-popover__trigger:focus-visible {
  outline: 2px solid hsl(var(--accent) / 70%);
  outline-offset: 2px;
}

/* The button lets go of what it shows while the popover is out. */
.glass-popover__trigger[data-away] > :deep(*) {
  opacity: 0;
}

.glass-popover__trigger :deep(svg) {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}

[data-glass='css'] .glass-popover__trigger {
  background: hsl(var(--bg) / 60%);
  box-shadow: 0 0 0 1px hsl(var(--fg) / 10%);
}

[data-glass='wait'] .glass-popover__trigger {
  background: hsl(var(--bg) / 60%);
}

/* A box that follows the popover's glass and casts its shadow. */
.glass-popover__shadow {
  position: absolute;
  top: 0;
  left: 0;
  box-shadow:
    0 20px 48px hsl(0 0% 0% / 10.5%),
    0 3px 10px hsl(0 0% 0% / 4.5%);
  opacity: 0;
  pointer-events: none;
}

.glass-popover__panel {
  position: absolute;
  z-index: 2;
  top: 50%;
  left: 50%;
  width: 288px;
  max-width: calc(100vw - 16px);
  color: hsl(var(--fg));
  translate: -50% -50%;
}

.glass-popover__panel[hidden] {
  display: none;
}

[data-glass='css'] .glass-popover__panel {
  border: 1px solid hsl(var(--line));
  border-radius: 24px;
  backdrop-filter: blur(16px);
  background: hsl(var(--bg) / 85%);
}

.glass-popover__body {
  display: flex;
  flex-direction: column;
  padding: 16px;
  gap: 12px;
  transform-origin: center;
}

.glass-popover__title {
  padding: 0 4px;
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
  letter-spacing: -0.01em;
  line-height: 1.3;
}

.glass-popover__description {
  padding: 0 4px;
  margin: -8px 0 0;
  color: hsl(var(--muted));
  font-size: 0.875rem;
  line-height: 1.625;
}
</style>
