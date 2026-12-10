<script lang="ts">
// A stage for liquid glass: its content is what the glass lies over, and the glass components inside it
// draw on one canvas over a picture of it in WebGL2. The glass bends, magnifies and frosts it.
//
// The picture is the stage's own markup and the app's stylesheets painted as an image (an SVG
// foreignObject), taken again when the stage changes size, when what lies under the glass changes and when
// the theme changes. The page's web fonts are put into the picture; images and anything loaded from
// another address are not. The glass components mark their own elements `data-glass-skip`: they keep their
// place in the picture but show nothing there. Without WebGL2 the stage sets `data-glass="css"` and the
// components fall back on CSS (`data-glass` is `wait` until the first picture is ready, then `ready`).
//
// GlassConfig sets what the stages and labels inside it do unless they say otherwise: the look of the lens,
// whether held glass follows the pointer, and the tempo of label changes.
import { computed, type ComputedRef, inject, type InjectionKey } from 'vue'
import type { LensPreset, LensSettings } from './shared/glass/lens'
import type { SwapTempo } from './shared/glass/motion'
import type { Stage } from './shared/glass/stage'

/** What the glass inside a GlassConfig does unless it says otherwise. */
export interface GlassConfigValue {
  /** The look of the stages' lens: clear (default), frosted or thick. */
  readonly preset?: LensPreset
  /** Settings of the lens laid over the preset, for the stages that do not choose a preset of their own. */
  readonly lens?: Partial<LensSettings>
  /** Whether a held glass follows the pointer a little and swings back when let go (on by default). */
  readonly pull?: boolean
  /** The tempo of label changes (GlassSwap): default, or quick (250 ms instead of about 400). */
  readonly tempo?: SwapTempo
}

/** The stage that the glass components inside a GlassStage draw on. */
export const STAGE_KEY: InjectionKey<Stage> = Symbol('glass-stage')
/** The settings of the nearest GlassConfig. */
export const CONFIG_KEY: InjectionKey<ComputedRef<GlassConfigValue>> = Symbol('glass-config')

const NO_CONFIG = computed<GlassConfigValue>(() => ({}))

/** The settings of the nearest GlassConfig around (none: every default). */
export function useGlassConfig(): ComputedRef<GlassConfigValue> {
  return inject(CONFIG_KEY, NO_CONFIG)
}

/** The stage a glass component draws on: the nearest GlassStage around it. */
export function useGlassStage(): Stage {
  const stage = inject(STAGE_KEY, null)
  if (stage === null) throw new Error('A glass component needs a GlassStage around it.')
  return stage
}
</script>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, provide, ref, watchEffect } from 'vue'
import { LENS_PRESETS } from './shared/glass/lens'
import { Stage as StageModel } from './shared/glass/stage'

const props = withDefaults(
  defineProps<{
    /** The look of glass the components do not set themselves: clear (default), frosted or thick. */
    preset?: LensPreset
    /** Settings of the lens laid over the preset (bend, mag, disp, frost, tint, bevel). */
    lens?: Partial<LensSettings>
    /** Whether a held glass follows the pointer a little and swings back when let go (on by default). */
    pull?: boolean
  }>(),
  {
    preset: undefined,
    lens: undefined,
    pull: undefined,
  },
)

defineSlots<{
  /** What the glass lies over, and the glass components that lie on it. */
  default?: () => unknown
}>()

const config = useGlassConfig()
const stage = new StageModel()
const host = ref<HTMLDivElement | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)
provide(STAGE_KEY, stage)

// A stage that chooses its own preset leaves the GlassConfig's lens aside.
watchEffect(() => {
  const settings: LensSettings = {
    ...LENS_PRESETS[props.preset ?? config.value.preset ?? 'clear'],
    ...(props.preset === undefined ? config.value.lens : undefined),
    ...props.lens,
  }
  const { bend, mag, disp, frost, tint, bevel } = settings
  stage.lens = { bend, mag, disp, frost, tint, bevel }
  stage.pull = props.pull ?? config.value.pull ?? true
  stage.mark()
})

// The glass components inside have put their parts on the stage already: Vue mounts them first.
onMounted(() => {
  if (host.value !== null && canvas.value !== null) stage.attach(host.value, canvas.value)
})

onBeforeUnmount(() => stage.detach())
</script>

<template>
  <div ref="host" class="glass-stage" data-slot="glass-stage">
    <slot />
    <canvas ref="canvas" class="glass-stage__canvas" aria-hidden="true" data-glass-skip="" />
  </div>
</template>

<style scoped>
.glass-stage {
  position: relative;
  isolation: isolate;
  overflow: hidden;
}

.glass-stage__canvas {
  position: absolute;
  z-index: 1;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
