<script setup lang="ts">
// A group of panels that handles resize, side by side or stacked: each panel is sized in pixels or
// shares the room left, between a least and a most size, and some fold away. A handle answers the
// pointer, the arrow keys, Home and End, and Enter or a double click, which fold a collapsible panel
// and bring another back to its first size. Each panel shows the slot named after its id; the layout
// is kept under `storageKey`, or bound with `v-model:layout`.
import { computed, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  handleValues,
  layoutOf,
  movePanels,
  moveToBound,
  PANEL_STEP,
  type PanelBox,
  panelBoxes,
  type PanelLayout,
  type PanelSpec,
  readPanelLayout,
  togglePanel,
} from './shared/panels'

export interface ResizablePanel extends PanelSpec {
  /** What the panel is called, for the label of its handle. */
  name?: string
}

/** What the keyboard asks of a handle: a step back or forward, the least or the most size, and Enter. */
type HandleKey = 'back' | 'forward' | 'least' | 'most' | 'toggle'

const props = withDefaults(
  defineProps<{
    /** The panels, in order. A panel with no `size` shares the room the sized ones leave. */
    panels: ResizablePanel[]
    /** Side by side, or stacked. */
    direction?: 'horizontal' | 'vertical'
    /** The key of this browser's storage the layout is kept under: start it with the application's own. */
    storageKey?: string
  }>(),
  {
    direction: 'horizontal',
  },
)

/** The layout, for an application that keeps it itself. */
const model = defineModel<PanelLayout>('layout')

const { t } = useI18n()
const id = useId()
const group = ref<HTMLElement | null>(null)
const measured = ref<number[]>([])
/** The handle being dragged, by the index of the panel before it. */
const dragging = ref<number | null>(null)
// A drag: where it began, the sizes and the layout then, and the layout it has reached.
let move: { from: number; sizes: number[]; layout: PanelLayout; last: PanelLayout } | null = null

if (model.value === undefined) model.value = stored()

const layout = computed<PanelLayout>(() => model.value ?? { sizes: {}, collapsed: [] })
const horizontal = computed(() => props.direction === 'horizontal')
const boxes = computed(() => panelBoxes(props.panels, layout.value))
// What each handle tells: the handle at `index` follows the panel at `index`.
const values = computed(() =>
  props.panels.slice(1).map((_, index) => handleValues(props.panels, measured.value, index)),
)

/** The layout kept under the key of this browser's storage, which may be missing or refuse. */
function stored(): PanelLayout {
  try {
    const raw = props.storageKey === undefined ? null : localStorage.getItem(props.storageKey)
    return readPanelLayout(raw === null ? null : JSON.parse(raw), props.panels)
  } catch {
    return readPanelLayout(null, props.panels)
  }
}

function keep(next: PanelLayout) {
  if (props.storageKey === undefined) return
  try {
    localStorage.setItem(props.storageKey, JSON.stringify(next))
  } catch {
    // Not saved: the layout holds until the page is reloaded.
  }
}

function panelsOf(): HTMLElement[] {
  return [...(group.value?.querySelectorAll<HTMLElement>(':scope > .panels__panel') ?? [])]
}

/** The size of each panel on screen, 0 for a folded one. */
function measure(): number[] {
  return panelsOf().map((panel) => {
    if (panel.hidden) return 0
    const box = panel.getBoundingClientRect()
    return horizontal.value ? box.width : box.height
  })
}

// The handles tell the sizes on screen: read them when the layout or the group's own size changes.
function read() {
  const now = panelsOf().map((panel) =>
    panel.hidden ? 0 : Math.round(horizontal.value ? panel.offsetWidth : panel.offsetHeight),
  )
  if (now.length !== measured.value.length || now.some((size, at) => size !== measured.value[at])) measured.value = now
}

let observer: ResizeObserver | undefined
onMounted(() => {
  read()
  if (group.value === null) return
  observer = new ResizeObserver(read)
  observer.observe(group.value)
})
onBeforeUnmount(() => observer?.disconnect())
watch([layout, horizontal, () => props.panels.length], read, { flush: 'post' })

const along = (event: PointerEvent) => (horizontal.value ? event.clientX : event.clientY)

function onDown(index: number, event: PointerEvent) {
  if (event.button !== 0) return
  event.preventDefault()
  const handle = event.currentTarget as HTMLElement
  handle.setPointerCapture(event.pointerId)
  move = { from: along(event), sizes: measure(), layout: layout.value, last: layout.value }
  dragging.value = index
}

function onMove(index: number, event: PointerEvent) {
  if (move === null || dragging.value !== index) return
  move.last = layoutOf(props.panels, movePanels(props.panels, move.sizes, index, along(event) - move.from), move.layout)
  model.value = move.last
}

function onUp() {
  if (move === null) return
  keep(move.last)
  move = null
  dragging.value = null
}

function keyOf(key: string): HandleKey | undefined {
  if (key === (horizontal.value ? 'ArrowLeft' : 'ArrowUp')) return 'back'
  if (key === (horizontal.value ? 'ArrowRight' : 'ArrowDown')) return 'forward'
  if (key === 'Home') return 'least'
  if (key === 'End') return 'most'
  return key === 'Enter' ? 'toggle' : undefined
}

/** Does what the keyboard asks of the handle after panel `index`; a double click asks what Enter does. */
function ask(index: number, key: HandleKey) {
  const sizes = measure()
  let next: PanelLayout
  if (key === 'toggle') {
    const panel = props.panels[handleValues(props.panels, sizes, index).panel]
    if (panel === undefined) return
    next = togglePanel(props.panels, layout.value, panel.id)
  } else {
    const delta =
      key === 'back' ? -PANEL_STEP : key === 'forward' ? PANEL_STEP : moveToBound(props.panels, sizes, index, key)
    next = layoutOf(props.panels, movePanels(props.panels, sizes, index, delta, false), layout.value)
  }
  model.value = next
  keep(next)
}

function onKey(index: number, event: KeyboardEvent) {
  const key = keyOf(event.key)
  if (key === undefined) return
  event.preventDefault()
  ask(index, key)
}

function boxStyle(box: PanelBox | undefined): Record<string, string> {
  if (box === undefined) return {}
  const [min, max] = horizontal.value ? (['min-width', 'max-width'] as const) : (['min-height', 'max-height'] as const)
  return {
    flex: box.shares ? `${box.size} 1 0px` : `0 1 ${box.size}px`,
    [min]: `${box.min}px`,
    ...(Number.isFinite(box.max) ? { [max]: `${box.max}px` } : {}),
  }
}

/** The label of the handle after panel `index`: it names the panel it sizes, when that one has a name. */
function labelOf(index: number): string {
  const name = props.panels[values.value[index]?.panel ?? index]?.name
  return name === undefined ? t('controls.panels.resize') : t('controls.panels.resizeOf', { name })
}
</script>

<template>
  <div ref="group" class="panels" :class="`panels--${direction}`">
    <template v-for="(panel, at) in panels" :key="panel.id">
      <div
        v-if="at > 0"
        role="separator"
        class="panels__handle"
        :class="{ 'panels__handle--dragging': dragging === at - 1 }"
        :aria-orientation="horizontal ? 'vertical' : 'horizontal'"
        :aria-label="labelOf(at - 1)"
        :aria-controls="`${id}-${values[at - 1]?.panel ?? at}`"
        :aria-valuemin="values[at - 1]?.min ?? 0"
        :aria-valuemax="values[at - 1]?.max ?? 0"
        :aria-valuenow="values[at - 1]?.now ?? 0"
        :title="t('controls.panels.hint')"
        tabindex="0"
        @pointerdown="onDown(at - 1, $event)"
        @pointermove="onMove(at - 1, $event)"
        @pointerup="onUp"
        @pointercancel="onUp"
        @lostpointercapture="onUp"
        @keydown="onKey(at - 1, $event)"
        @dblclick="ask(at - 1, 'toggle')"
      />
      <div :id="`${id}-${at}`" class="panels__panel" :hidden="boxes[at]?.folded" :style="boxStyle(boxes[at])">
        <slot :name="panel.id" />
      </div>
    </template>
  </div>
</template>

<style scoped>
.panels {
  display: flex;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

.panels--vertical {
  flex-direction: column;
}

.panels__panel {
  min-width: 0;
  min-height: 0;
  overflow: auto;
}

/* A hairline with a wider grip around it, which thickens under the pointer, the focus and a drag. */
.panels__handle {
  position: relative;
  z-index: 10;
  flex: 0 0 auto;
  background: hsl(var(--line));
  outline: none;
  touch-action: none;
}

.panels--horizontal > .panels__handle {
  width: 1px;
  cursor: col-resize;
}

.panels--vertical > .panels__handle {
  height: 1px;
  cursor: row-resize;
}

.panels__handle::before,
.panels__handle::after {
  position: absolute;
  content: '';
}

.panels__handle::before {
  background: hsl(var(--accent));
  opacity: 0;
  transition: opacity 0.15s ease-out;
}

.panels--horizontal > .panels__handle::before {
  inset: 0 -1px;
}

.panels--vertical > .panels__handle::before {
  inset: -1px 0;
}

.panels--horizontal > .panels__handle::after {
  inset: 0 -4px;
}

.panels--vertical > .panels__handle::after {
  inset: -4px 0;
}

.panels__handle:hover::before,
.panels__handle:focus-visible::before,
.panels__handle--dragging::before {
  opacity: 1;
}
</style>
