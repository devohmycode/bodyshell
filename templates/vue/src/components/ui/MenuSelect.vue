<script setup lang="ts">
// A button that shows the current choice and opens a short list to pick another, in one list or in
// groups. The list floats over the page and closes on a pick, a press outside or a scroll; moving
// over an option previews it.
import { ChevronDown } from '@lucide/vue'
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'

export interface MenuOption<T extends string> {
  value: T
  label: string
}

const props = defineProps<{
  modelValue: string
  options?: MenuOption<string>[]
  groups?: MenuOption<string>[][]
  label: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
  preview: [value: string]
  close: []
}>()

const open = ref(false)
const root = ref<HTMLElement | null>(null)
const panel = ref<HTMLElement | null>(null)
const panelStyle = ref<Record<string, string>>({})
const scrollers: EventTarget[] = []

const flatOptions = computed(() => props.groups?.flat() ?? props.options ?? [])
const currentLabel = computed(() => (
  flatOptions.value.find(option => option.value === props.modelValue)?.label ?? props.modelValue
))

function place() {
  const trigger = root.value?.querySelector('button')
  if (!trigger) return

  const rect = trigger.getBoundingClientRect()
  const width = Math.max(rect.width, 180)
  const menuHeight = Math.min(panel.value?.offsetHeight ?? 280, 320)
  const spaceBelow = window.innerHeight - rect.bottom
  const openUp = spaceBelow < menuHeight + 12 && rect.top > spaceBelow
  const left = Math.min(Math.max(8, rect.right - width), window.innerWidth - width - 8)

  panelStyle.value = {
    top: openUp ? `${Math.max(8, rect.top - menuHeight - 6)}px` : `${rect.bottom + 6}px`,
    left: `${left}px`,
    width: `${width}px`,
  }
}

function choose(value: string) {
  emit('update:modelValue', value)
  close()
}

function watchScroll() {
  let node = root.value?.parentElement ?? null
  while (node) {
    const style = getComputedStyle(node)
    if (/(auto|scroll)/.test(`${style.overflow}${style.overflowY}`)) {
      node.addEventListener('scroll', close, { passive: true })
      scrollers.push(node)
    }
    node = node.parentElement
  }
  window.addEventListener('scroll', close, true)
}

function unwatchScroll() {
  for (const node of scrollers) node.removeEventListener('scroll', close)
  scrollers.length = 0
  window.removeEventListener('scroll', close, true)
}

function close() {
  if (!open.value) return
  open.value = false
  window.removeEventListener('pointerdown', onPointerDown, true)
  window.removeEventListener('resize', place)
  unwatchScroll()
  emit('close')
}

function onPointerDown(event: PointerEvent) {
  const target = event.target as Node
  if (root.value?.contains(target) || panel.value?.contains(target)) return
  close()
}

async function toggle() {
  if (open.value) {
    close()
    return
  }

  open.value = true
  await nextTick()
  place()
  window.addEventListener('pointerdown', onPointerDown, true)
  window.addEventListener('resize', place)
  watchScroll()
}

onBeforeUnmount(close)
</script>

<template>
  <div ref="root" class="menu">
    <button
      class="menu-button menu__trigger"
      type="button"
      :aria-label="label"
      aria-haspopup="listbox"
      :aria-expanded="open"
      @click="toggle"
    >
      <span>{{ currentLabel }}</span>
      <ChevronDown :size="15" />
    </button>
    <Teleport to="body">
      <div
        v-if="open"
        ref="panel"
        class="menu__panel"
        role="listbox"
        :style="panelStyle"
      >
      <template v-if="groups">
        <div v-for="(group, groupIndex) in groups" :key="groupIndex" class="menu__group">
          <button
            v-for="option in group"
            :key="option.value"
            type="button"
            role="option"
            :aria-selected="option.value === modelValue"
            @mouseenter="emit('preview', option.value)"
            @focus="emit('preview', option.value)"
            @click="choose(option.value)"
          >
            {{ option.label }}
          </button>
        </div>
      </template>
      <template v-else>
        <button
          v-for="option in options"
          :key="option.value"
          type="button"
          role="option"
          :aria-selected="option.value === modelValue"
          @click="choose(option.value)"
        >
          {{ option.label }}
        </button>
      </template>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.menu {
  position: relative;
}

.menu__trigger {
  justify-content: space-between;
  width: 210px;
}

.menu__panel {
  position: fixed;
  z-index: 80;
  max-height: min(320px, calc(100vh - 16px));
  padding: 6px;
  border: 1px solid hsl(var(--line));
  border-radius: 10px;
  background: hsl(var(--panel));
  box-shadow: var(--shadow);
  overflow: auto;
}

.menu__group + .menu__group {
  margin-top: 6px;
  padding-top: 6px;
  border-top: 1px solid hsl(var(--line));
}

.menu__panel button {
  display: block;
  width: 100%;
  padding: 7px 10px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  text-align: left;
}

.menu__panel button:hover,
.menu__panel button[aria-selected="true"] {
  background: hsl(var(--accent) / 18%);
}
</style>
