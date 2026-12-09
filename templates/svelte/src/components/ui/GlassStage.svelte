<script lang="ts" module>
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
  import { getContext, hasContext } from 'svelte'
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
  export const STAGE_KEY = Symbol('glass-stage')
  /** The settings of the nearest GlassConfig: an object whose fields follow its properties. */
  export const CONFIG_KEY = Symbol('glass-config')

  const NO_CONFIG: GlassConfigValue = {}

  /** The settings of the nearest GlassConfig around (none: every default). Read its fields where they are used. */
  export function useGlassConfig(): GlassConfigValue {
    return hasContext(CONFIG_KEY) ? getContext<GlassConfigValue>(CONFIG_KEY) : NO_CONFIG
  }

  /** The stage a glass component draws on: the nearest GlassStage around it. */
  export function useGlassStage(): Stage {
    const stage = getContext<Stage | undefined>(STAGE_KEY)
    if (stage === undefined) throw new Error('A glass component needs a GlassStage around it.')
    return stage
  }
</script>

<script lang="ts">
  import { setContext, type Snippet, untrack } from 'svelte'
  import type { HTMLAttributes } from 'svelte/elements'
  import { LENS_PRESETS } from './shared/glass/lens'
  import { Stage as StageModel } from './shared/glass/stage'

  interface Props extends HTMLAttributes<HTMLDivElement> {
    /** The look of glass the components do not set themselves: clear (default), frosted or thick. */
    preset?: LensPreset
    /** Settings of the lens laid over the preset (bend, mag, disp, frost, tint, bevel). */
    lens?: Partial<LensSettings>
    /** Whether a held glass follows the pointer a little and swings back when let go (on by default). */
    pull?: boolean
    /** What the glass lies over, and the glass components that lie on it. */
    children?: Snippet
  }

  let { preset, lens, pull, class: className, children, ...rest }: Props = $props()

  const config = useGlassConfig()
  // A plain object, never a reactive one: the frame loop reads and writes it many times a frame.
  const stage = new StageModel()
  let host = $state<HTMLDivElement | null>(null)
  let canvas = $state<HTMLCanvasElement | null>(null)
  setContext(STAGE_KEY, stage)

  // A stage that chooses its own preset leaves the GlassConfig's lens aside.
  $effect.pre(() => {
    const settings: LensSettings = {
      ...LENS_PRESETS[preset ?? config.preset ?? 'clear'],
      ...(preset === undefined ? config.lens : undefined),
      ...lens,
    }
    const { bend, mag, disp, frost, tint, bevel } = settings
    stage.lens = { bend, mag, disp, frost, tint, bevel }
    stage.pull = pull ?? config.pull ?? true
    stage.mark()
  })

  // The glass components inside have put their parts on the stage already: Svelte runs their effects first.
  $effect(() => {
    if (host === null || canvas === null) return
    const [element, surface] = [host, canvas]
    untrack(() => stage.attach(element, surface))
    return () => stage.detach()
  })
</script>

<div {...rest} bind:this={host} class={['glass-stage', className]} data-slot="glass-stage">
  {@render children?.()}
  <canvas bind:this={canvas} class="glass-stage__canvas" aria-hidden="true" data-glass-skip=""
  ></canvas>
</div>

<style>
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
