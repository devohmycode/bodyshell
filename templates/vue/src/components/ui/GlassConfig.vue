<script setup lang="ts">
// What the glass inside it does unless it says otherwise: the look of every GlassStage's lens, whether held
// glass follows the pointer, and the tempo of GlassSwap's label changes. It draws nothing of its own.
import { computed, provide } from 'vue'
import { CONFIG_KEY } from './GlassStage.vue'
import type { LensPreset, LensSettings } from './shared/glass/lens'
import type { SwapTempo } from './shared/glass/motion'

const props = withDefaults(
  defineProps<{
    /** The look of the stages' lens: clear (default), frosted or thick. */
    preset?: LensPreset
    /** Settings of the lens laid over the preset, for the stages that do not choose a preset of their own. */
    lens?: Partial<LensSettings>
    /** Whether a held glass follows the pointer a little and swings back when let go (on by default). */
    pull?: boolean
    /** The tempo of label changes (GlassSwap): default, or quick (250 ms instead of about 400). */
    tempo?: SwapTempo
  }>(),
  {
    preset: undefined,
    lens: undefined,
    pull: undefined,
    tempo: undefined,
  },
)

defineSlots<{
  /** The stages and labels these settings reach, however deep inside. */
  default?: () => unknown
}>()

provide(
  CONFIG_KEY,
  computed(() => ({
    preset: props.preset,
    lens: props.lens,
    pull: props.pull,
    tempo: props.tempo,
  })),
)
</script>

<template>
  <slot />
</template>
