<script setup lang="ts">
// A dropdown menu of liquid glass on a GlassStage: the menu grows over its button from the button's own glass.
// The press throws the button down; the menu comes down from above and settles, and folds back into the button
// when it closes. From the keys it opens and closes at once: arrows, Home, End, a letter, Enter or Space to choose,
// Escape to close. Values from the liquid-glass kit (glass-popup.tsx, its MORPH).
import { type Component, onBeforeUnmount, onMounted, ref, useId } from 'vue'
import { useGlassStage } from './GlassStage.vue'
import { MorphPopup } from './shared/glass/popup'

/** One entry of a glass menu: an item, or a line between items. */
export type GlassMenuItem =
  | {
      readonly label: string
      readonly icon?: Component
      /** Shown in the danger colour. */
      readonly danger?: boolean
      readonly disabled?: boolean
      readonly onSelect?: () => void
    }
  | 'separator'

withDefaults(
  defineProps<{
    /** The button's accessible name, when what it shows is not text. */
    triggerLabel?: string
    /** The menu's accessible name. */
    label: string
    items: readonly GlassMenuItem[]
  }>(),
  {
    triggerLabel: undefined,
  },
)

const emit = defineEmits<{
  /** Told when it opens or closes. */
  openChange: [open: boolean]
}>()

defineSlots<{
  /** What the glass button shows: its label (a GlassSwap comes back letter by letter) and an icon. */
  trigger?: () => unknown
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
  part = new MorphPopup(stage, elements, 1, 24)
  part.onOpenChange = (open) => emit('openChange', open)
  remove = stage.add(part)
})

onBeforeUnmount(() => {
  remove()
  part?.dispose()
  part = null
})

function select(item: Exclude<GlassMenuItem, 'separator'>) {
  if (!item.disabled) item.onSelect?.()
}
</script>

<template>
  <div ref="root" class="glass-dropdown" data-slot="glass-dropdown-menu" data-glass-skip="">
    <span ref="wrap" class="glass-dropdown__wrap">
      <button
        ref="trigger"
        type="button"
        class="glass-dropdown__trigger"
        aria-haspopup="menu"
        aria-expanded="false"
        :aria-controls="`${id}-menu`"
        :aria-label="triggerLabel"
      >
        <slot name="trigger" />
      </button>
    </span>
    <span ref="shadow" class="glass-dropdown__shadow" aria-hidden="true" />
    <div :id="`${id}-menu`" ref="panel" class="glass-dropdown__panel" hidden>
      <div ref="list" class="glass-dropdown__list" role="menu" :aria-label="label">
        <template v-for="(item, index) in items" :key="index">
          <div v-if="item === 'separator'" class="glass-dropdown__separator" role="separator" />
          <div
            v-else
            class="glass-dropdown__item"
            :class="{ 'glass-dropdown__item--danger': item.danger }"
            role="menuitem"
            tabindex="-1"
            :aria-disabled="item.disabled ? true : undefined"
            @click="select(item)"
          >
            <component :is="item.icon" v-if="item.icon" aria-hidden="true" />
            {{ item.label }}
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.glass-dropdown {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.glass-dropdown__wrap {
  display: block;
}

.glass-dropdown__trigger {
  display: inline-flex;
  height: 48px;
  align-items: center;
  justify-content: center;
  padding: 0 24px;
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

.glass-dropdown__trigger:focus-visible {
  outline: 2px solid hsl(var(--accent) / 70%);
  outline-offset: 2px;
}

/* The button lets go of what it shows while the menu is out. */
.glass-dropdown__trigger[data-away] > :deep(*) {
  opacity: 0;
}

.glass-dropdown__trigger :deep(svg) {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}

[data-glass='css'] .glass-dropdown__trigger {
  background: hsl(var(--bg) / 60%);
  box-shadow: 0 0 0 1px hsl(var(--fg) / 10%);
}

[data-glass='wait'] .glass-dropdown__trigger {
  background: hsl(var(--bg) / 60%);
}

/* A box that follows the menu's glass and casts its shadow. */
.glass-dropdown__shadow {
  position: absolute;
  top: 0;
  left: 0;
  box-shadow:
    0 20px 48px hsl(0 0% 0% / 10.5%),
    0 3px 10px hsl(0 0% 0% / 4.5%);
  opacity: 0;
  pointer-events: none;
}

.glass-dropdown__panel {
  position: absolute;
  z-index: 2;
  top: 50%;
  left: 50%;
  min-width: 176px;
  color: hsl(var(--fg));
  font-size: 15px;
  font-weight: 500;
  line-height: 1.25;
  translate: -50% -50%;
}

.glass-dropdown__panel[hidden] {
  display: none;
}

[data-glass='css'] .glass-dropdown__panel {
  border: 1px solid hsl(var(--line));
  border-radius: 24px;
  backdrop-filter: blur(16px);
  background: hsl(var(--bg) / 85%);
}

.glass-dropdown__list {
  display: flex;
  flex-direction: column;
  padding: 6px;
  transform-origin: center;
}

.glass-dropdown__separator {
  height: 1px;
  margin: 4px 14px;
  background: hsl(var(--fg) / 15%);
}

.glass-dropdown__item {
  display: flex;
  height: 40px;
  align-items: center;
  padding: 0 14px;
  border-radius: 16px;
  cursor: pointer;
  gap: 10px;
  outline: none;
  white-space: nowrap;
}

.glass-dropdown__item:focus-visible {
  outline: 2px solid hsl(var(--accent) / 70%);
  outline-offset: 2px;
}

.glass-dropdown__item[aria-disabled='true'] {
  cursor: default;
  opacity: 0.4;
}

.glass-dropdown__item[data-highlighted] {
  background: hsl(var(--fg) / 10%);
}

.glass-dropdown__item--danger {
  color: hsl(var(--danger));
}

.glass-dropdown__item svg {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}
</style>
