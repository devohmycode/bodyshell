<script lang="ts">
  // What the glass inside it does unless it says otherwise: the look of every GlassStage's lens, whether held
  // glass follows the pointer, and the tempo of GlassSwap's label changes. It draws nothing of its own.
  import { setContext, type Snippet } from 'svelte'
  import { CONFIG_KEY, type GlassConfigValue } from './GlassStage.svelte'
  import type { LensPreset, LensSettings } from './shared/glass/lens'
  import type { SwapTempo } from './shared/glass/motion'

  interface Props {
    /** The look of the stages' lens: clear (default), frosted or thick. */
    preset?: LensPreset
    /** Settings of the lens laid over the preset, for the stages that do not choose a preset of their own. */
    lens?: Partial<LensSettings>
    /** Whether a held glass follows the pointer a little and swings back when let go (on by default). */
    pull?: boolean
    /** The tempo of label changes (GlassSwap): default, or quick (250 ms instead of about 400). */
    tempo?: SwapTempo
    /** The stages and labels these settings reach, however deep inside. */
    children?: Snippet
  }

  let { preset, lens, pull, tempo, children }: Props = $props()

  // Its fields read the properties as they are now: what reads them follows their changes.
  setContext<GlassConfigValue>(CONFIG_KEY, {
    get preset() {
      return preset
    },
    get lens() {
      return lens
    },
    get pull() {
      return pull
    },
    get tempo() {
      return tempo
    },
  })
</script>

{@render children?.()}
