<script setup lang="ts">
// A multitrack timeline: tracks with mute, solo and lock, and clips to drag, trim, split, copy and
// paste, with snapping, zoom and scrolling at the edges. Every edit goes through a timeline store
// (shared/timeline.ts), which keeps the history to undo it. A playhead follows a media clock
// (shared/media.ts), a layer shows the edits someone proposes as ghosts, and files can be dropped
// on a track.
import {
  Headphones,
  Lock,
  Magnet,
  MoveHorizontal,
  Redo2,
  Scissors,
  Trash2,
  Undo2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from '@lucide/vue'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, useId, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/ui/AppButton.vue'
import ToggleButton from '@/components/ui/ToggleButton.vue'
import type { MediaClock } from './shared/media'
import { ownsKey } from './shared/media-shortcuts'
import {
  type ClipStep,
  clipBeside,
  clipEnd,
  copyClips,
  edgeScroll,
  fitScale,
  ghostsOf,
  isAudible,
  MAX_SCALE,
  moveClips,
  pasteClips,
  projectEnd,
  removeClips,
  rulerLabel,
  rulerStep,
  rulerTicks,
  scrollForZoom,
  setTrack,
  snapPoints,
  snapShift,
  splitClips,
  type TimelineClip,
  type TimelineClipboard,
  type TimelineEdit,
  type TimelineGhost,
  type TimelineProject,
  type TimelineProposal,
  type TimelineStore,
  type TrackChange,
  trimClip,
  zoomBy,
} from './shared/timeline'

/** Where dropped files fell: on a track, at a time. */
export interface TimelineDrop {
  trackId: string
  timeMs: number
}

const props = withDefaults(
  defineProps<{
    store: TimelineStore
    /** The clock of the player, which the playhead follows and a click on the ruler moves. */
    clock?: MediaClock | null
    /** Edits someone proposes, shown as ghosts until the application accepts them with applyProposal. */
    proposal?: TimelineProposal | null
    /** Files dropped on a track; the application makes clips of them, with insertClips. */
    onDropFiles?: (files: File[], at: TimelineDrop) => void
  }>(),
  {
    clock: null,
    proposal: null,
    onDropFiles: undefined,
  },
)

const LANE_PX = 48
const SNAP_PX = 8
const EDGE_PX = 6
const DRAG_PX = 3
// The empty time after the last clip, so that a clip can be dragged past it.
const TAIL_MS = 5000

/** Where a clip shows during a drag, and how many tracks down it went. */
interface Shown {
  startMs: number
  durationMs: number
  rows: number
}

interface Preview {
  shown: Map<string, Shown>
  refused: boolean
  snapMs: number | null
}

interface Drag {
  mode: 'move' | 'start' | 'end'
  ids: string[]
  pointerId: number
  x: number
  y: number
  scroll: number
  project: TimelineProject
  points: number[]
  active: boolean
  lastX: number
  lastY: number
  free: boolean
  edit: TimelineEdit | null
}

const { t } = useI18n()
const keysId = useId()
const view = ref<HTMLDivElement>()
const content = ref<HTMLDivElement>()
const playhead = ref<HTMLDivElement>()
const state = shallowRef(props.store.getState())
// The zoom and the part in view: only the ruler follows them, the clips sit in percents.
const viewport = shallowRef({ scale: 100, scrollLeft: 0, width: 0 })
const snapping = ref(true)
const preview = shallowRef<Preview | null>(null)
const focusId = ref<string | null>(null)
const drop = shallowRef<TimelineDrop | null>(null)
const message = shallowRef({ id: 0, text: '' })
let drag: Drag | null = null
let clipboard: TimelineClipboard | null = null
let cursor = 0
let hovered: HTMLElement | null = null

watch(
  () => props.store,
  (store, _, onCleanup) => {
    state.value = store.getState()
    onCleanup(
      store.subscribe(() => {
        state.value = store.getState()
      }),
    )
  },
  { immediate: true },
)

const project = computed(() => state.value.project)
const selection = computed(() => state.value.selection)
const selected = computed(() => new Set(state.value.selection))
const byTrack = computed(() => {
  const groups = new Map<string, TimelineClip[]>(project.value.tracks.map((track) => [track.id, []]))
  for (const clip of project.value.clips) groups.get(clip.trackId)?.push(clip)
  return groups
})
const ghostsByTrack = computed(() => {
  const groups = new Map<string, TimelineGhost[]>()
  if (props.proposal === null) return groups
  for (const ghost of ghostsOf(project.value, props.proposal)) {
    const list = groups.get(ghost.clip.trackId) ?? []
    list.push(ghost)
    groups.set(ghost.clip.trackId, list)
  }
  return groups
})
const lengthMs = computed(() => Math.max(projectEnd(project.value), props.clock?.getState().durationMs ?? 0) + TAIL_MS)
const tabbable = computed(() => {
  const id = focusId.value
  if (id !== null && project.value.clips.some((clip) => clip.id === id)) return id
  return selection.value[0] ?? project.value.clips[0]?.id ?? null
})
const ruler = computed(() => {
  const { scale, scrollLeft, width } = viewport.value
  const step = rulerStep(scale)
  const perMs = scale / 1000
  const ticks = rulerTicks(scrollLeft / perMs - step.majorMs, (scrollLeft + width) / perMs + step.majorMs, step)
  return ticks.map((tick) => ({
    ...tick,
    left: tick.timeMs * perMs,
    label: tick.major ? rulerLabel(tick.timeMs, step.majorMs) : '',
  }))
})

const spoken = (ms: number) => rulerLabel(ms, 50)
/** A time as a share of the timeline's length: clips placed so stay in place when the zoom changes the width. */
const share = (ms: number) => `${(ms / lengthMs.value) * 100}%`

function clipStyle(clip: TimelineClip) {
  const shown = preview.value?.shown.get(clip.id)
  return {
    left: share(shown?.startMs ?? clip.startMs),
    width: share(shown?.durationMs ?? clip.durationMs),
    transform: shown !== undefined && shown.rows !== 0 ? `translateY(${shown.rows * LANE_PX}px)` : undefined,
  }
}

function announce(text: string) {
  message.value = { id: message.value.id + 1, text }
}

const now = () => (props.clock === null ? cursor : props.clock.getState().timeMs)

/** Keeps an edit in the history and says how it went. */
function commit(edit: TimelineEdit, label: string): TimelineEdit {
  const before = project.value
  const result = props.store.apply(edit, label)
  if (!result.ok) announce(t(`player.timeline.refused.${result.reason}`))
  else if (result.project !== before) announce(t('player.timeline.done', { label }))
  return result
}

function changeTrack(trackId: string, change: TrackChange, label: string) {
  props.store.apply(setTrack(props.store.getState().project, trackId, change), label)
}

/**
 * Changes the zoom, keeping the time under a point of the view, or under its middle, in place. The
 * zoom only sets the width of the content, where the clips sit in percents. It never goes below the
 * scale at which the timeline fills the view.
 */
function zoomTo(wanted: number, anchorPx?: number) {
  const element = view.value
  const inner = content.value
  if (element === undefined || inner === undefined) return
  const from = viewport.value.scale
  const next = Math.min(MAX_SCALE, Math.max(wanted, (element.clientWidth * 1000) / lengthMs.value))
  const scroll = scrollForZoom(element.scrollLeft, anchorPx ?? element.clientWidth / 2, from, next)
  inner.style.width = `${(lengthMs.value * next) / 1000}px`
  element.scrollLeft = scroll
  viewport.value = { scale: next, scrollLeft: element.scrollLeft, width: element.clientWidth }
}

const zoomStep = (steps: number) => zoomTo(zoomBy(viewport.value.scale, steps))

function fit() {
  const element = view.value
  if (element === undefined) return
  zoomTo(fitScale(lengthMs.value - TAIL_MS, element.clientWidth - 16), 0)
  element.scrollLeft = 0
  viewport.value = { ...viewport.value, scrollLeft: 0 }
}

function onScroll() {
  const element = view.value
  if (element === undefined) return
  const { scale } = viewport.value
  if (viewport.value.scrollLeft !== element.scrollLeft || viewport.value.width !== element.clientWidth) {
    viewport.value = { scale, scrollLeft: element.scrollLeft, width: element.clientWidth }
  }
}

// Ctrl and the wheel zoom around the pointer; the listener must not be passive to keep the page from zooming.
function onWheel(event: WheelEvent) {
  const element = view.value
  if ((!event.ctrlKey && !event.metaKey) || element === undefined) return
  event.preventDefault()
  const steps = -event.deltaY / (event.deltaMode === 1 ? 3 : 100)
  zoomTo(zoomBy(viewport.value.scale, steps), event.clientX - element.getBoundingClientRect().left)
}

let observer: ResizeObserver | undefined
onMounted(() => {
  const element = view.value
  if (element === undefined) return
  // A first zoom that shows the whole project, then the same zoom as the view's width changes.
  zoomTo(fitScale(projectEnd(project.value), element.clientWidth - 16), 0)
  observer = new ResizeObserver(() => zoomTo(viewport.value.scale, 0))
  observer.observe(element)
  element.addEventListener('wheel', onWheel, { passive: false })
})
onBeforeUnmount(() => {
  observer?.disconnect()
  view.value?.removeEventListener('wheel', onWheel)
})
// An edit that changes the length changes the width the scale gives.
watch(lengthMs, () => zoomTo(viewport.value.scale, 0), { flush: 'post' })

// The playhead follows the clock without rendering the timeline again, and the view pages along while it plays.
function place(timeMs: number, playing: boolean) {
  playhead.value?.style.setProperty('--at', String(timeMs))
  const element = view.value
  if (!playing || element === undefined || drag?.active === true) return
  const x = (timeMs * viewport.value.scale) / 1000
  if (x > element.scrollLeft + element.clientWidth - 24 || x < element.scrollLeft)
    element.scrollLeft = x - element.clientWidth * 0.1
}
watch(
  () => props.clock,
  (clock, _, onCleanup) => {
    if (clock === null) {
      place(cursor, false)
      return
    }
    place(clock.getState().timeMs, false)
    onCleanup(clock.subscribe((next) => place(next.timeMs, next.playing)))
  },
  { immediate: true, flush: 'post' },
)

function focusClip(id: string) {
  focusId.value = id
  void nextTick(() => content.value?.querySelector<HTMLElement>(`[data-clip-id="${CSS.escape(id)}"]`)?.focus())
}

function timeAt(clientX: number): number {
  const inner = content.value
  if (inner === undefined) return 0
  return Math.max(0, ((clientX - inner.getBoundingClientRect().left) * 1000) / viewport.value.scale)
}

function seek(timeMs: number) {
  if (props.clock === null) {
    cursor = timeMs
    playhead.value?.style.setProperty('--at', String(timeMs))
  } else props.clock.seek(timeMs)
}

/** The edge of a clip under the pointer, which a drag trims; none on a clip too narrow to hold both. */
function edgeAt(element: HTMLElement, clientX: number): 'start' | 'end' | null {
  const box = element.getBoundingClientRect()
  if (box.width < EDGE_PX * 3) return null
  if (clientX - box.left <= EDGE_PX) return 'start'
  if (box.right - clientX <= EDGE_PX) return 'end'
  return null
}

/** Works out where the dragged clips go, from the pointer and the scroll. */
function follow(current: Drag) {
  const element = view.value
  if (element === undefined) return
  const perMs = viewport.value.scale / 1000
  let delta = (current.lastX - current.x + element.scrollLeft - current.scroll) / perMs
  const threshold = SNAP_PX / perMs
  const snapOn = snapping.value && !current.free
  const base = current.project
  const picked = base.clips.filter((clip) => current.ids.includes(clip.id))
  const shown = new Map<string, Shown>()
  let snapMs: number | null = null
  let edit: TimelineEdit
  if (current.mode === 'move') {
    if (snapOn) {
      const snap = snapShift(
        current.points,
        picked.flatMap((clip) => [clip.startMs + delta, clipEnd(clip) + delta]),
        threshold,
      )
      if (snap !== null) {
        delta += snap.shiftMs
        snapMs = snap.atMs
      }
    }
    const rows = Math.round((current.lastY - current.y) / LANE_PX)
    edit = moveClips(base, current.ids, delta, rows)
    const rowOf = new Map(base.tracks.map((track, row) => [track.id, row]))
    if (edit.ok) {
      for (const clip of edit.project.clips) {
        const before = picked.find((candidate) => candidate.id === clip.id)
        if (before !== undefined) {
          shown.set(clip.id, {
            startMs: clip.startMs,
            durationMs: clip.durationMs,
            rows: (rowOf.get(clip.trackId) ?? 0) - (rowOf.get(before.trackId) ?? 0),
          })
        }
      }
    } else {
      const earliest = Math.min(...picked.map((clip) => clip.startMs))
      const used = picked.map((clip) => rowOf.get(clip.trackId) ?? 0)
      const shift = Math.min(Math.max(rows, -Math.min(...used)), base.tracks.length - 1 - Math.max(...used))
      const moved = Math.max(Math.round(delta), -earliest)
      for (const clip of picked)
        shown.set(clip.id, { startMs: clip.startMs + moved, durationMs: clip.durationMs, rows: shift })
    }
  } else {
    const clip = picked[0]
    if (clip === undefined) return
    let time = (current.mode === 'start' ? clip.startMs : clipEnd(clip)) + delta
    if (snapOn) {
      const snap = snapShift(current.points, [time], threshold)
      if (snap !== null) {
        time += snap.shiftMs
        snapMs = snap.atMs
      }
    }
    edit = trimClip(base, clip.id, current.mode, time)
    const after = edit.ok ? (edit.project.clips.find((candidate) => candidate.id === clip.id) ?? clip) : clip
    shown.set(clip.id, { startMs: after.startMs, durationMs: after.durationMs, rows: 0 })
  }
  current.edit = edit
  preview.value = { shown, refused: !edit.ok, snapMs }
}

// While a drag nears an edge of the view, the view scrolls and the drag follows.
let frame = 0
function scrollAtEdges() {
  const current = drag
  const element = view.value
  if (current === null || !current.active || element === undefined) return
  const box = element.getBoundingClientRect()
  const step = edgeScroll(current.lastX, box.left, box.right)
  if (step !== 0) {
    const before = element.scrollLeft
    element.scrollLeft += step
    if (element.scrollLeft !== before) follow(current)
  }
  frame = requestAnimationFrame(scrollAtEdges)
}
onBeforeUnmount(() => cancelAnimationFrame(frame))

function onPointerDown(event: PointerEvent) {
  if (event.button !== 0) return
  const element = (event.target as HTMLElement).closest<HTMLElement>('[data-clip-id]')
  const id = element?.dataset.clipId
  if (element === null || id === undefined) {
    if (!event.ctrlKey && !event.metaKey && !event.shiftKey) props.store.select([])
    return
  }
  const additive = event.ctrlKey || event.metaKey || event.shiftKey
  let ids = selection.value
  if (event.ctrlKey || event.metaKey) ids = selected.value.has(id) ? ids.filter((other) => other !== id) : [...ids, id]
  else if (event.shiftKey) ids = selected.value.has(id) ? ids : [...ids, id]
  else if (!selected.value.has(id)) ids = [id]
  props.store.select(ids)
  focusId.value = id
  if (additive && !ids.includes(id)) return
  const mode = edgeAt(element, event.clientX) ?? 'move'
  const base = props.store.getState().project
  const moving = mode === 'move' ? [...ids] : [id]
  drag = {
    mode,
    ids: moving,
    pointerId: event.pointerId,
    x: event.clientX,
    y: event.clientY,
    scroll: view.value?.scrollLeft ?? 0,
    project: base,
    points: snapPoints(base, new Set(moving), [now()]),
    active: false,
    lastX: event.clientX,
    lastY: event.clientY,
    free: event.altKey,
    edit: null,
  }
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
}

function onPointerMove(event: PointerEvent) {
  const current = drag
  if (current === null) {
    // Over the edge of a clip, the pointer shows that a drag trims it.
    const element = (event.target as HTMLElement).closest<HTMLElement>('[data-clip-id]')
    if (hovered !== null && hovered !== element) hovered.style.cursor = ''
    hovered = element
    if (element !== null && element.dataset.locked === undefined)
      element.style.cursor = edgeAt(element, event.clientX) === null ? '' : 'ew-resize'
    return
  }
  if (current.pointerId !== event.pointerId) return
  current.lastX = event.clientX
  current.lastY = event.clientY
  current.free = event.altKey
  if (!current.active && Math.hypot(event.clientX - current.x, event.clientY - current.y) < DRAG_PX) return
  if (!current.active) {
    current.active = true
    frame = requestAnimationFrame(scrollAtEdges)
  }
  follow(current)
}

function endDrag(event: PointerEvent, keep: boolean) {
  const current = drag
  if (current === null || current.pointerId !== event.pointerId) return
  drag = null
  cancelAnimationFrame(frame)
  preview.value = null
  if (keep && current.active && current.edit !== null) {
    commit(current.edit, current.mode === 'move' ? t('player.timeline.move') : t('player.timeline.trim'))
  }
}

function onRulerDown(event: PointerEvent) {
  if (event.button !== 0) return
  event.stopPropagation()
  const target = event.currentTarget as HTMLElement
  seek(timeAt(event.clientX))
  target.setPointerCapture(event.pointerId)
  const move = (next: PointerEvent) => seek(timeAt(next.clientX))
  const up = () => {
    target.removeEventListener('pointermove', move)
    target.removeEventListener('pointerup', up)
    target.removeEventListener('pointercancel', up)
  }
  target.addEventListener('pointermove', move)
  target.addEventListener('pointerup', up)
  target.addEventListener('pointercancel', up)
}

function accepts(event: DragEvent, trackId: string): boolean {
  return (
    props.onDropFiles !== undefined &&
    (event.dataTransfer?.types.includes('Files') ?? false) &&
    project.value.tracks.find((track) => track.id === trackId)?.locked !== true
  )
}

function onDragOver(event: DragEvent, trackId: string) {
  if (!accepts(event, trackId) || event.dataTransfer === null) return
  event.preventDefault()
  event.dataTransfer.dropEffect = 'copy'
  const timeMs = Math.round(timeAt(event.clientX))
  if (drop.value?.trackId !== trackId || drop.value.timeMs !== timeMs) drop.value = { trackId, timeMs }
}

function onDrop(event: DragEvent, trackId: string) {
  if (!accepts(event, trackId) || event.dataTransfer === null) return
  event.preventDefault()
  drop.value = null
  props.onDropFiles?.([...event.dataTransfer.files], { trackId, timeMs: Math.round(timeAt(event.clientX)) })
}

function undo() {
  const label = props.store.undo()
  if (label !== null) announce(t('player.timeline.undone', { label }))
}

function redo() {
  const label = props.store.redo()
  if (label !== null) announce(t('player.timeline.redone', { label }))
}

const split = () =>
  commit(
    splitClips(project.value, now(), selection.value.length > 0 ? selection.value : undefined),
    t('player.timeline.split'),
  )
const remove = () => commit(removeClips(project.value, selection.value), t('player.timeline.remove'))

function goTo(id: string | null, extend: boolean) {
  if (id === null) return
  props.store.select(extend ? [...selection.value.filter((other) => other !== id), id] : [id])
  focusClip(id)
}

const STEPS: Record<string, ClipStep> = {
  ArrowLeft: 'previous',
  ArrowRight: 'next',
  ArrowUp: 'up',
  ArrowDown: 'down',
  Home: 'first',
  End: 'last',
}

function onKeydown(event: KeyboardEvent) {
  if (event.defaultPrevented || ownsKey(event.target, event.key)) return
  const mod = event.ctrlKey || event.metaKey
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
  const current = tabbable.value
  const fps = props.clock?.getState().fps ?? null
  const step = STEPS[key]
  let handled = true
  if (mod && key === 'z') {
    if (event.shiftKey) redo()
    else undo()
  } else if (mod && key === 'y') redo()
  else if (mod && key === 'a') props.store.select(project.value.clips.map((clip) => clip.id))
  else if (mod && (key === 'c' || key === 'x')) {
    const board = copyClips(project.value, selection.value)
    if (board === null) return
    clipboard = board
    if (key === 'x') commit(removeClips(project.value, selection.value), t('player.timeline.cut'))
    else announce(t('player.timeline.copied', { n: board.clips.length }, board.clips.length))
  } else if (mod && key === 'v') {
    const clip = project.value.clips.find((candidate) => candidate.id === current)
    const trackId = clip?.trackId ?? project.value.tracks.find((track) => track.locked !== true)?.id
    if (clipboard === null || trackId === undefined) return
    const edit = commit(pasteClips(project.value, clipboard, now(), trackId), t('player.timeline.paste'))
    const first = edit.ok ? edit.selection?.[0] : undefined
    if (first !== undefined) focusClip(first)
  } else if (mod) handled = false
  else if (event.altKey && (key === 'ArrowLeft' || key === 'ArrowRight')) {
    const by = event.shiftKey ? 1000 : fps === null ? 100 : 1000 / fps
    commit(moveClips(project.value, selection.value, key === 'ArrowLeft' ? -by : by), t('player.timeline.move'))
  } else if (event.altKey && (key === 'ArrowUp' || key === 'ArrowDown')) {
    commit(moveClips(project.value, selection.value, 0, key === 'ArrowUp' ? -1 : 1), t('player.timeline.move'))
  } else if (step !== undefined && !event.altKey) {
    // Arrows lead from clip to clip; elsewhere in the timeline, they are left to the player.
    const from = (event.target as HTMLElement).closest<HTMLElement>('[data-clip-id]')?.dataset.clipId
    if (from === undefined) return
    goTo(clipBeside(project.value, from, step), event.shiftKey)
  } else if (key === 'Delete' || key === 'Backspace') remove()
  else if (key === 's') split()
  else if (key === 'q' || key === 'w') {
    const ids = selection.value.length > 0 ? selection.value : current === null ? [] : [current]
    for (const id of ids)
      commit(
        trimClip(props.store.getState().project, id, key === 'q' ? 'start' : 'end', now()),
        t('player.timeline.trim'),
      )
  } else if (key === '+' || key === '=') zoomStep(1)
  else if (key === '-') zoomStep(-1)
  else if (key === 'n') snapping.value = !snapping.value
  else if (key === 'Escape' && selection.value.length > 0) props.store.select([])
  else handled = false
  if (handled) event.preventDefault()
}
</script>

<template>
  <div class="timeline" role="group" :aria-label="t('player.timeline.timeline')" @keydown="onKeydown">
    <div class="timeline__toolbar">
      <AppButton
        variant="ghost"
        size="icon"
        :aria-label="t('player.timeline.undo')"
        :title="state.undoLabel ?? undefined"
        :disabled="state.undoLabel === null"
        @click="undo"
      >
        <Undo2 :size="16" />
      </AppButton>
      <AppButton
        variant="ghost"
        size="icon"
        :aria-label="t('player.timeline.redo')"
        :title="state.redoLabel ?? undefined"
        :disabled="state.redoLabel === null"
        @click="redo"
      >
        <Redo2 :size="16" />
      </AppButton>
      <AppButton variant="ghost" size="icon" :aria-label="t('player.timeline.split')" @click="split">
        <Scissors :size="16" />
      </AppButton>
      <AppButton
        variant="ghost"
        size="icon"
        :aria-label="t('player.timeline.remove')"
        :disabled="selection.length === 0"
        @click="remove"
      >
        <Trash2 :size="16" />
      </AppButton>
      <ToggleButton v-model="snapping" size="icon" :label="t('player.timeline.snap')">
        <Magnet :size="16" />
      </ToggleButton>
      <span class="timeline__spacer" />
      <AppButton variant="ghost" size="icon" :aria-label="t('player.timeline.zoomOut')" @click="zoomStep(-1)">
        <ZoomOut :size="16" />
      </AppButton>
      <AppButton variant="ghost" size="icon" :aria-label="t('player.timeline.zoomIn')" @click="zoomStep(1)">
        <ZoomIn :size="16" />
      </AppButton>
      <AppButton variant="ghost" size="icon" :aria-label="t('player.timeline.fit')" @click="fit">
        <MoveHorizontal :size="16" />
      </AppButton>
    </div>
    <div class="timeline__body">
      <div class="timeline__heads">
        <div class="timeline__corner" />
        <div
          v-for="track in project.tracks"
          :key="track.id"
          class="timeline__head"
          role="group"
          :aria-label="track.label"
        >
          <span class="timeline__name">{{ track.label }}</span>
          <ToggleButton
            size="icon"
            class="timeline__toggle"
            :label="t('player.timeline.mute')"
            :model-value="track.muted === true"
            @update:model-value="changeTrack(track.id, { muted: $event }, t('player.timeline.mute'))"
          >
            <VolumeX :size="14" />
          </ToggleButton>
          <ToggleButton
            size="icon"
            class="timeline__toggle"
            :label="t('player.timeline.solo')"
            :model-value="track.solo === true"
            @update:model-value="changeTrack(track.id, { solo: $event }, t('player.timeline.solo'))"
          >
            <Headphones :size="14" />
          </ToggleButton>
          <ToggleButton
            size="icon"
            class="timeline__toggle"
            :label="t('player.timeline.lock')"
            :model-value="track.locked === true"
            @update:model-value="changeTrack(track.id, { locked: $event }, t('player.timeline.lock'))"
          >
            <Lock :size="14" />
          </ToggleButton>
        </div>
      </div>
      <div ref="view" class="timeline__view" @scroll="onScroll">
        <div
          ref="content"
          class="timeline__content"
          @pointerdown="onPointerDown"
          @pointermove="onPointerMove"
          @pointerup="endDrag($event, true)"
          @pointercancel="endDrag($event, false)"
          @lostpointercapture="endDrag($event, true)"
        >
          <div class="timeline__ruler" aria-hidden="true" @pointerdown="onRulerDown">
            <div
              v-for="tick in ruler"
              :key="tick.timeMs"
              class="timeline__tick"
              :class="{ 'timeline__tick--major': tick.major }"
              :style="{ left: `${tick.left}px` }"
            >
              <span v-if="tick.major" class="timeline__label">{{ tick.label }}</span>
            </div>
          </div>
          <div
            v-for="track in project.tracks"
            :key="track.id"
            class="timeline__lane"
            :class="{ 'timeline__lane--locked': track.locked, 'timeline__lane--drop': drop?.trackId === track.id }"
            role="group"
            :aria-label="track.label"
            @dragover="onDragOver($event, track.id)"
            @dragleave="drop = null"
            @drop="onDrop($event, track.id)"
          >
            <div
              v-for="clip in byTrack.get(track.id)"
              :key="clip.id"
              role="button"
              :tabindex="clip.id === tabbable ? 0 : -1"
              :aria-pressed="selected.has(clip.id)"
              :aria-roledescription="t('player.timeline.clip')"
              :aria-label="
                t('player.timeline.clipPlace', {
                  label: clip.label,
                  start: spoken(clip.startMs),
                  end: spoken(clipEnd(clip)),
                })
              "
              :aria-describedby="keysId"
              :data-clip-id="clip.id"
              :data-locked="track.locked ? '' : undefined"
              class="timeline__clip"
              :class="[
                `timeline__clip--${track.kind ?? 'other'}`,
                {
                  'timeline__clip--selected': selected.has(clip.id),
                  'timeline__clip--quiet': !isAudible(project, track.id),
                  'timeline__clip--locked': track.locked,
                  'timeline__clip--dragged': preview?.shown.has(clip.id),
                  'timeline__clip--refused': preview?.refused && preview.shown.has(clip.id),
                },
              ]"
              :style="clipStyle(clip)"
            >
              <span class="timeline__clip-label">{{ clip.label }}</span>
            </div>
            <div
              v-for="ghost in ghostsByTrack.get(track.id)"
              :key="`${ghost.change}:${ghost.clip.id}`"
              role="img"
              :aria-label="t(`player.timeline.proposed.${ghost.change}`, { label: ghost.clip.label })"
              class="timeline__ghost"
              :class="{ 'timeline__ghost--removed': ghost.change === 'removed' }"
              :style="{ left: share(ghost.clip.startMs), width: share(ghost.clip.durationMs) }"
            >
              <span class="timeline__clip-label">{{ ghost.clip.label }}</span>
            </div>
            <div v-if="drop?.trackId === track.id" class="timeline__drop" :style="{ left: share(drop.timeMs) }" />
          </div>
          <div v-if="preview?.snapMs != null" class="timeline__snap" :style="{ left: share(preview.snapMs) }" />
          <div
            ref="playhead"
            class="timeline__playhead"
            aria-hidden="true"
            :style="{ left: `calc(var(--at, 0) * 100% / ${lengthMs})` }"
          />
        </div>
      </div>
    </div>
    <p :id="keysId" class="visually-hidden">{{ t('player.timeline.keys') }}</p>
    <div aria-live="polite" class="visually-hidden">
      <span v-if="message.text !== ''" :key="message.id">{{ message.text }}</span>
    </div>
  </div>
</template>

<style scoped>
.timeline {
  display: grid;
  min-width: 0;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius);
  background: hsl(var(--panel) / var(--panel-alpha, 100%));
}

.timeline__toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  padding: 6px;
  border-bottom: 1px solid hsl(var(--line));
  gap: 4px;
}

.timeline__spacer {
  flex: 1;
}

.timeline__body {
  display: flex;
  min-width: 0;
}

.timeline__heads {
  width: 168px;
  flex-shrink: 0;
  border-right: 1px solid hsl(var(--line));
}

.timeline__corner,
.timeline__ruler {
  height: 28px;
  border-bottom: 1px solid hsl(var(--line));
}

.timeline__head,
.timeline__lane {
  height: 48px;
  border-bottom: 1px solid hsl(var(--line) / 60%);
}

.timeline__head {
  display: flex;
  align-items: center;
  padding: 0 8px;
  gap: 4px;
}

.timeline__name {
  min-width: 0;
  flex: 1;
  overflow: hidden;
  font-size: 0.75rem;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.timeline__head :deep(.timeline__toggle) {
  width: 28px;
  height: 28px;
}

.timeline__view {
  position: relative;
  min-width: 0;
  flex: 1;
  overflow-x: auto;
  overflow-y: hidden;
}

.timeline__content {
  position: relative;
}

.timeline__ruler {
  position: relative;
  cursor: pointer;
  touch-action: none;
  user-select: none;
}

.timeline__tick {
  position: absolute;
  bottom: 0;
  height: 6px;
  border-left: 1px solid hsl(var(--line));
}

.timeline__tick--major {
  height: 12px;
}

.timeline__label {
  position: absolute;
  bottom: 12px;
  left: 4px;
  color: hsl(var(--muted));
  font-size: 0.7rem;
  font-variant-numeric: tabular-nums;
}

.timeline__lane {
  position: relative;
}

.timeline__lane--locked {
  background: repeating-linear-gradient(135deg, transparent 0 8px, hsl(var(--line) / 50%) 8px 10px);
}

.timeline__lane--drop {
  background: hsl(var(--accent) / 6%);
}

.timeline__clip,
.timeline__ghost {
  position: absolute;
  top: 4px;
  bottom: 4px;
  display: flex;
  min-width: 4px;
  align-items: center;
  overflow: hidden;
  border-radius: var(--radius-sm);
  font-size: 0.75rem;
}

.timeline__clip {
  border: 1px solid hsl(var(--line));
  background: hsl(var(--input));
  cursor: grab;
  outline: none;
  touch-action: none;
  user-select: none;
}

.timeline__clip--video {
  border-color: hsl(var(--accent) / 60%);
  background: hsl(var(--accent) / 20%);
}

.timeline__clip--audio {
  border-color: hsl(var(--success) / 60%);
  background: hsl(var(--success) / 20%);
}

.timeline__clip--text {
  border-color: hsl(var(--warning) / 60%);
  background: hsl(var(--warning) / 20%);
}

.timeline__clip--selected {
  border-color: hsl(var(--accent));
  box-shadow: 0 0 0 1px hsl(var(--accent));
}

.timeline__clip:focus-visible {
  box-shadow: 0 0 0 3px hsl(var(--accent) / 50%);
}

.timeline__clip--quiet {
  opacity: 0.5;
}

.timeline__clip--locked {
  cursor: not-allowed;
}

.timeline__clip--dragged {
  z-index: 10;
  box-shadow: var(--shadow);
  cursor: grabbing;
}

.timeline__clip--refused {
  border-color: hsl(var(--danger));
  background: hsl(var(--danger) / 15%);
}

.timeline__clip-label {
  overflow: hidden;
  padding: 0 8px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.timeline__ghost {
  z-index: 20;
  border: 2px dashed hsl(var(--accent));
  background: hsl(var(--accent) / 10%);
  pointer-events: none;
}

.timeline__ghost--removed {
  border-color: hsl(var(--danger));
  background: hsl(var(--danger) / 10%);
  text-decoration: line-through;
}

.timeline__drop,
.timeline__snap,
.timeline__playhead {
  position: absolute;
  top: 0;
  bottom: 0;
  pointer-events: none;
}

.timeline__drop {
  width: 2px;
  background: hsl(var(--accent));
}

.timeline__snap {
  z-index: 30;
  width: 1px;
  background: hsl(var(--warning));
}

.timeline__playhead {
  z-index: 30;
  width: 2px;
  background: hsl(var(--danger));
  transform: translateX(-50%);
}
</style>
