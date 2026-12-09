<script setup lang="ts">
// A button that shows the current choice and opens a short list to pick another, in one list or in
// groups. The list floats over the page and closes on a pick, a press outside or a scroll; moving
// over an option previews it. At the keyboard, Enter, Space or the arrows open it on the current
// choice; the arrows, Home, End and the first letters move; Enter picks; Escape closes it without
// a change and Tab leaves it.
import { ChevronDown } from '@lucide/vue'
import { computed, nextTick, onBeforeUnmount, ref, useId } from 'vue'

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

const id = useId()
const open = ref(false)
const root = ref<HTMLElement | null>(null)
const panel = ref<HTMLElement | null>(null)
const panelStyle = ref<Record<string, string>>({})
const scrollers: EventTarget[] = []

const flatOptions = computed(() => props.groups?.flat() ?? props.options ?? [])
const currentLabel = computed(
  () => flatOptions.value.find((option) => option.value === props.modelValue)?.label ?? props.modelValue,
)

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
  close(true)
}

function trigger() {
  return root.value?.querySelector<HTMLButtonElement>('.menu__trigger') ?? null
}

function optionButtons() {
  return [...(panel.value?.querySelectorAll<HTMLButtonElement>('[role="option"]') ?? [])]
}

/** Puts the focus on an option, by its place in the list, kept within the list. */
function focusOption(index: number) {
  const all = optionButtons()
  all[Math.min(Math.max(index, 0), all.length - 1)]?.focus()
}

function focusedIndex() {
  return optionButtons().findIndex((option) => option === document.activeElement)
}

// The letters typed in a row, to reach an option by its first letters.
let typed = ''
let typedAt = 0

function typeAhead(letter: string) {
  const now = Date.now()
  typed = now - typedAt > 700 ? letter : typed + letter
  typedAt = now
  const all = optionButtons()
  const labels = all.map((option) => option.textContent?.trim().toLowerCase() ?? '')
  // One letter again moves to the next option it starts; more letters narrow the search.
  const from = typed.length === 1 ? focusedIndex() + 1 : Math.max(focusedIndex(), 0)
  const order = [...all.keys()].map((step) => (from + step) % all.length)
  const found = order.find((index) => labels[index]?.startsWith(typed.toLowerCase()))
  if (found !== undefined) focusOption(found)
}

function onTriggerKeydown(event: KeyboardEvent) {
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
  event.preventDefault()
  if (!open.value) void toggle()
}

function onPanelKeydown(event: KeyboardEvent) {
  const moves: Record<string, () => number> = {
    ArrowDown: () => focusedIndex() + 1,
    ArrowUp: () => focusedIndex() - 1,
    Home: () => 0,
    End: () => optionButtons().length - 1,
  }
  const move = moves[event.key]
  if (move) {
    event.preventDefault()
    focusOption(move())
  } else if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    close(true)
  } else if (event.key === 'Tab') {
    // Back on the button, the browser moves the focus on from there.
    close(true)
  } else if (event.key.length === 1 && event.key !== ' ' && !event.ctrlKey && !event.metaKey && !event.altKey) {
    event.preventDefault()
    typeAhead(event.key)
  }
}

/** A scroll of the page closes the list; one of the list itself, as the arrows move in it, does not. */
function closeOnScroll(event: Event) {
  if (event.target instanceof Node && panel.value?.contains(event.target)) return
  close()
}

function watchScroll() {
  let node = root.value?.parentElement ?? null
  while (node) {
    const style = getComputedStyle(node)
    if (/(auto|scroll)/.test(`${style.overflow}${style.overflowY}`)) {
      node.addEventListener('scroll', closeOnScroll, { passive: true })
      scrollers.push(node)
    }
    node = node.parentElement
  }
  window.addEventListener('scroll', closeOnScroll, true)
}

function unwatchScroll() {
  for (const node of scrollers) node.removeEventListener('scroll', closeOnScroll)
  scrollers.length = 0
  window.removeEventListener('scroll', closeOnScroll, true)
}

/** Closes the list; `refocus` gives the focus back to the button. */
function close(refocus = false) {
  if (!open.value) return
  open.value = false
  if (refocus) trigger()?.focus()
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
  // The list opens on the current choice, or on its first option.
  const all = optionButtons()
  focusOption(
    Math.max(
      all.findIndex((option) => option.getAttribute('aria-selected') === 'true'),
      0,
    ),
  )
  window.addEventListener('pointerdown', onPointerDown, true)
  window.addEventListener('resize', place)
  watchScroll()
}

onBeforeUnmount(() => close())
</script>

<template>
  <div ref="root" class="menu">
    <button
      class="menu-button menu__trigger"
      type="button"
      :aria-labelledby="`${id}-label ${id}-value`"
      aria-haspopup="listbox"
      :aria-expanded="open"
      :aria-controls="open ? `${id}-list` : undefined"
      @click="toggle"
      @keydown="onTriggerKeydown"
    >
      <span :id="`${id}-label`" class="visually-hidden">{{ label }}</span>
      <span :id="`${id}-value`">{{ currentLabel }}</span>
      <ChevronDown :size="15" />
    </button>
    <Teleport to="body">
      <div
        v-if="open"
        :id="`${id}-list`"
        ref="panel"
        class="menu__panel"
        role="listbox"
        :aria-labelledby="`${id}-label`"
        :style="panelStyle"
        @keydown="onPanelKeydown"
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
.menu__panel button[aria-selected='true'] {
  background: hsl(var(--accent) / 18%);
}
</style>
