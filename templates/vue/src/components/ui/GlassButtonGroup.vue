<script lang="ts">
// A toolbar of glass buttons: related actions share one body of glass that swells as a whole under the
// pointer, and an icon opens into its word while pointed at or focused. Bodies (GlassButtonGroupBody) are of
// inverse, surface or clear glass; clear glass turns its text light over a dark picture. The buttons are
// GlassButtonGroupItem. Values from the liquid-glass kit.
import type { InjectionKey, Ref } from 'vue'

export interface GlassGroupContext {
  /** Whether the items marked `keep` stay open: when the stage is wide enough. */
  readonly keep: Readonly<Ref<boolean>>
  /** Tells the glass to follow the bodies' sizes for a moment. */
  readonly follow: () => void
}

/** The toolbar around a GlassButtonGroupItem. */
export const GROUP_KEY: InjectionKey<GlassGroupContext> = Symbol('glass-button-group')
</script>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, onUpdated, provide, ref } from 'vue'
import { useGlassStage } from './GlassStage.vue'
import { ask } from './shared/glass/stage'
import { GroupPart } from './shared/glass/parts/button-group'

defineProps<{
  /** What the toolbar is called for a screen reader. */
  label: string
}>()

defineSlots<{
  /** The bodies of glass: GlassButtonGroupBody, each holding GlassButtonGroupItem. */
  default?: () => unknown
}>()

const stage = useGlassStage()
const toolbar = ref<HTMLDivElement | null>(null)
const keep = ref(false)
let part: GroupPart | null = null
let remove = () => {}

provide(GROUP_KEY, {
  keep,
  follow: () => {
    if (part) part.followUntil = performance.now() + 570
    ask()
  },
})

const items = () => Array.from(toolbar.value?.querySelectorAll<HTMLElement>('[data-glass-item]') ?? [])

// One tab stop: the first item, then the one last focused.
function roving() {
  items().forEach((item, index) => {
    if (!item.hasAttribute('data-roved')) item.tabIndex = index === 0 ? 0 : -1
  })
}

onMounted(() => {
  roving()
  if (toolbar.value === null) return
  part = new GroupPart(stage, toolbar.value)
  part.onKeep = (value) => {
    keep.value = value
  }
  remove = stage.add(part)
})

onUpdated(roving)

onBeforeUnmount(() => {
  remove()
  part?.dispose()
  part = null
})

function onKeyDown(event: KeyboardEvent) {
  const list = items()
  const index = list.indexOf(document.activeElement as HTMLElement)
  if (index < 0) return
  const to = ({ ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: list.length - 1 } as Record<string, number>)[
    event.key
  ]
  if (to === undefined) return
  event.preventDefault()
  list[(to + list.length) % list.length]?.focus()
}

function onFocus(event: FocusEvent) {
  const list = items()
  if (!list.includes(event.target as HTMLElement)) return
  list.forEach((item) => {
    item.tabIndex = item === event.target ? 0 : -1
    item.setAttribute('data-roved', '')
  })
}
</script>

<template>
  <div
    ref="toolbar"
    class="glass-group"
    role="toolbar"
    :aria-label="label"
    data-slot="glass-button-group"
    data-glass-skip=""
    @keydown="onKeyDown"
    @focusin="onFocus"
  >
    <slot />
  </div>
</template>

<style scoped>
.glass-group {
  position: relative;
  z-index: 2;
  display: flex;
  gap: 8px;
}
</style>
