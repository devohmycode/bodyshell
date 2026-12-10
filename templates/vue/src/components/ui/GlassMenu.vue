<script setup lang="ts">
// A menu of liquid glass on a GlassStage: the button's own glass pours down into the menu, the side facing it
// first, and runs back when it closes. One entry may hold a submenu: a card of the same glass beside its row,
// opened by pointing at it, Enter, Space or the right arrow (the left arrow and Escape close it). From the keys
// the menu opens and closes at once. Values from the liquid-glass kit (glass-menu.tsx and glass-popup.tsx).
import { ChevronRight } from '@lucide/vue'
import { type Component, computed, onBeforeUnmount, onMounted, ref, useId } from 'vue'
import { useGlassStage } from './GlassStage.vue'
import { MenuPart } from './shared/glass/parts/menu'

/** One entry of a GlassMenu: an item (one may hold a submenu's items), or a line between items. */
export type GlassMenuEntry =
  | {
      readonly label: string
      readonly icon?: Component
      /** Shown in the danger colour. */
      readonly danger?: boolean
      readonly disabled?: boolean
      readonly onSelect?: () => void
      /** The submenu's items: they open beside this entry. */
      readonly items?: readonly GlassMenuEntry[]
    }
  | 'separator'

const props = defineProps<{
  /** The button's and the menu's accessible name. */
  label: string
  items: readonly GlassMenuEntry[]
}>()

const emit = defineEmits<{
  /** Told when it opens or closes. */
  openChange: [open: boolean]
}>()

defineSlots<{
  /** What the round glass button shows: an icon. */
  icon?: () => unknown
}>()

const stage = useGlassStage()
const root = ref<HTMLDivElement | null>(null)
const trigger = ref<HTMLButtonElement | null>(null)
const wrap = ref<HTMLSpanElement | null>(null)
const shadow = ref<HTMLSpanElement | null>(null)
const panel = ref<HTMLDivElement | null>(null)
const list = ref<HTMLDivElement | null>(null)
const sub = ref<HTMLDivElement | null>(null)
const id = useId()
const subItems = computed(() => {
  const parent = props.items.find((entry) => entry !== 'separator' && entry.items !== undefined)
  return parent !== undefined && parent !== 'separator' ? parent.items : undefined
})
let part: MenuPart | null = null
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
  part = new MenuPart(stage, elements, sub.value)
  part.onOpenChange = (open) => emit('openChange', open)
  remove = stage.add(part)
})

onBeforeUnmount(() => {
  remove()
  part?.dispose()
  part = null
})

function select(entry: Exclude<GlassMenuEntry, 'separator'>) {
  if (!entry.disabled && entry.items === undefined) entry.onSelect?.()
}
</script>

<template>
  <div ref="root" class="glass-menu" data-slot="glass-menu" data-glass-skip="">
    <span ref="wrap" class="glass-menu__wrap">
      <button
        ref="trigger"
        type="button"
        class="glass-menu__trigger"
        :aria-label="label"
        aria-haspopup="menu"
        aria-expanded="false"
        :aria-controls="`${id}-menu`"
      >
        <span class="glass-menu__icon" data-glass-label="">
          <slot name="icon" />
        </span>
      </button>
    </span>
    <span ref="shadow" class="glass-menu__shadow" aria-hidden="true" />
    <div :id="`${id}-menu`" ref="panel" class="glass-menu__panel" hidden>
      <div ref="list" class="glass-menu__list" role="menu" :aria-label="label">
        <template v-for="(entry, index) in items" :key="index">
          <div v-if="entry === 'separator'" class="glass-menu__separator" role="separator" />
          <div
            v-else
            :id="entry.items === undefined ? undefined : `${id}-parent`"
            class="glass-menu__item"
            :class="{ 'glass-menu__item--danger': entry.danger }"
            role="menuitem"
            tabindex="-1"
            :aria-disabled="entry.disabled ? true : undefined"
            :aria-haspopup="entry.items === undefined ? undefined : 'menu'"
            :aria-expanded="entry.items === undefined ? undefined : false"
            @click="select(entry)"
          >
            <component :is="entry.icon" v-if="entry.icon" aria-hidden="true" />
            {{ entry.label }}
            <ChevronRight v-if="entry.items !== undefined" class="glass-menu__more" aria-hidden="true" />
          </div>
        </template>
      </div>
      <div
        v-if="subItems !== undefined"
        ref="sub"
        class="glass-menu__sub"
        role="menu"
        :aria-labelledby="`${id}-parent`"
        hidden
      >
        <div class="glass-menu__list">
          <template v-for="(entry, index) in subItems" :key="index">
            <div v-if="entry === 'separator'" class="glass-menu__separator" role="separator" />
            <div
              v-else
              class="glass-menu__item"
              :class="{ 'glass-menu__item--danger': entry.danger }"
              role="menuitem"
              tabindex="-1"
              :aria-disabled="entry.disabled ? true : undefined"
              @click="select(entry)"
            >
              <component :is="entry.icon" v-if="entry.icon" aria-hidden="true" />
              {{ entry.label }}
            </div>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.glass-menu {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.glass-menu__wrap {
  display: block;
}

.glass-menu__trigger {
  display: inline-flex;
  width: 48px;
  height: 48px;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: hsl(var(--fg));
  cursor: pointer;
  outline: none;
  touch-action: none;
  transform-origin: center;
}

.glass-menu__trigger:focus-visible {
  outline: 2px solid hsl(var(--accent) / 70%);
  outline-offset: 2px;
}

.glass-menu__trigger :deep(svg) {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}

[data-glass='css'] .glass-menu__trigger {
  background: hsl(var(--bg) / 60%);
  box-shadow: 0 0 0 1px hsl(var(--fg) / 10%);
}

[data-glass='wait'] .glass-menu__trigger {
  background: hsl(var(--bg) / 60%);
}

.glass-menu__icon {
  display: inline-flex;
  align-items: center;
}

/* A box that follows the menu's glass and casts its shadow. */
.glass-menu__shadow {
  position: absolute;
  top: 0;
  left: 0;
  box-shadow:
    0 20px 48px hsl(0 0% 0% / 10.5%),
    0 3px 10px hsl(0 0% 0% / 4.5%);
  opacity: 0;
  pointer-events: none;
}

.glass-menu__panel {
  position: absolute;
  z-index: 2;
  top: calc(100% + 8px);
  left: 50%;
  min-width: 176px;
  color: hsl(var(--fg));
  font-size: 15px;
  font-weight: 500;
  line-height: 1.25;
  translate: -50% 0;
}

.glass-menu__sub {
  position: absolute;
  top: 0;
  left: calc(100% + 8px);
  min-width: 176px;
  transform-origin: left top;
}

.glass-menu__panel[hidden],
.glass-menu__sub[hidden] {
  display: none;
}

[data-glass='css'] .glass-menu__panel,
[data-glass='css'] .glass-menu__sub {
  border: 1px solid hsl(var(--line));
  border-radius: 24px;
  backdrop-filter: blur(16px);
  background: hsl(var(--bg) / 85%);
}

.glass-menu__list {
  display: flex;
  flex-direction: column;
  padding: 6px;
  transform-origin: center;
}

.glass-menu__separator {
  height: 1px;
  margin: 4px 14px;
  background: hsl(var(--fg) / 15%);
}

.glass-menu__item {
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

.glass-menu__item:focus-visible {
  outline: 2px solid hsl(var(--accent) / 70%);
  outline-offset: 2px;
}

.glass-menu__item[aria-disabled='true'] {
  cursor: default;
  opacity: 0.4;
}

.glass-menu__item[data-highlighted] {
  background: hsl(var(--fg) / 10%);
}

.glass-menu__item--danger {
  color: hsl(var(--danger));
}

.glass-menu__item svg {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}

.glass-menu__more {
  margin-left: auto;
  color: hsl(var(--muted));
}
</style>
