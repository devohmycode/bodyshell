<script setup lang="ts">
// Camera moves for a generation, in tiles that play the move under the pointer or the focus, with an
// intensity. The moves come from shared/generation.ts; when the model takes none, the tiles are
// greyed.
import { RadioGroupItem, RadioGroupRoot } from 'reka-ui'
import { onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import SliderControl from '@/components/ui/SliderControl.vue'
import { CAMERA_MOVES, type CameraChoice, type CameraMove } from './shared/generation'

defineProps<{
  /** When the model takes no camera move. */
  disabled?: boolean
}>()

const choice = defineModel<CameraChoice | null>({ required: true })

const { t } = useI18n()

// How each move shows in its tile: the scene behind, and the subject in front.
const FRAMES: Record<CameraMove, { scene: Keyframe[]; subject: Keyframe[] }> = {
  static: { scene: [], subject: [] },
  pan: {
    scene: [{ transform: 'translateX(14%)' }, { transform: 'translateX(-14%)' }],
    subject: [{ transform: 'translateX(40%)' }, { transform: 'translateX(-40%)' }],
  },
  tracking: { scene: [{ transform: 'translateX(16%)' }, { transform: 'translateX(-16%)' }], subject: [] },
  'dolly-in': {
    scene: [{ transform: 'scale(1)' }, { transform: 'scale(1.15)' }],
    subject: [{ transform: 'scale(1)' }, { transform: 'scale(1.6)' }],
  },
  'dolly-out': {
    scene: [{ transform: 'scale(1.15)' }, { transform: 'scale(1)' }],
    subject: [{ transform: 'scale(1.6)' }, { transform: 'scale(1)' }],
  },
  crane: {
    scene: [{ transform: 'translateY(-12%)' }, { transform: 'translateY(14%)' }],
    subject: [{ transform: 'translateY(-20%)' }, { transform: 'translateY(30%)' }],
  },
  orbit: {
    scene: [{ transform: 'translateX(-18%)' }, { transform: 'translateX(18%)' }],
    subject: [{ transform: 'scaleX(1)' }, { transform: 'scaleX(0.55)' }, { transform: 'scaleX(1)' }],
  },
  pov: {
    scene: [
      { transform: 'translate(0, 0)' },
      { transform: 'translate(2%, 4%)' },
      { transform: 'translate(-2%, 0)' },
      { transform: 'translate(0, 4%)' },
    ],
    subject: [
      { transform: 'translate(0, 0)' },
      { transform: 'translate(4%, 6%)' },
      { transform: 'translate(-4%, 0)' },
      { transform: 'translate(0, 6%)' },
    ],
  },
}

const playing = ref<CameraMove | null>(null)
const scenes = new Map<CameraMove, HTMLElement>()
const subjects = new Map<CameraMove, HTMLElement>()
let running: (Animation | undefined)[] = []

const stop = () => {
  running.forEach((animation) => animation?.cancel())
  running = []
}

// A tile plays its move while the pointer or the focus is on it.
watch(playing, (move) => {
  stop()
  const mode = document.documentElement.dataset['motion']
  if (
    move === null ||
    mode === 'reduced' ||
    mode === 'off' ||
    (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches)
  )
    return
  const timing: KeyframeAnimationOptions = {
    id: 'ui-motion',
    duration: move === 'pov' ? 1400 : 1800,
    iterations: Infinity,
    direction: 'alternate',
    easing: 'ease-in-out',
  }
  running = [
    FRAMES[move].scene.length > 0 ? scenes.get(move)?.animate(FRAMES[move].scene, timing) : undefined,
    FRAMES[move].subject.length > 0 ? subjects.get(move)?.animate(FRAMES[move].subject, timing) : undefined,
  ]
})
onBeforeUnmount(stop)

function choose(value: string) {
  const move = CAMERA_MOVES.find((candidate) => candidate === value)
  choice.value = move === undefined ? null : { move, intensity: choice.value?.intensity ?? 0.5 }
}

/** Keeps the elements of each tile, which its move animates. */
const keep = (into: Map<CameraMove, HTMLElement>, move: CameraMove) => (element: unknown) => {
  if (element instanceof HTMLElement) into.set(move, element)
}

function leave(move: CameraMove) {
  if (playing.value === move) playing.value = null
}
</script>

<template>
  <div class="camera" :class="{ 'camera--off': disabled }">
    <RadioGroupRoot
      class="camera__tiles"
      :aria-label="t('generation.camera.camera')"
      :model-value="choice?.move ?? 'none'"
      :disabled="disabled"
      @update:model-value="choose(String($event))"
    >
      <RadioGroupItem class="camera__tile camera__tile--none" value="none">{{
        t('generation.camera.none')
      }}</RadioGroupItem>
      <RadioGroupItem
        v-for="move in CAMERA_MOVES"
        :key="move"
        class="camera__tile"
        :value="move"
        @pointerenter="playing = move"
        @pointerleave="leave(move)"
        @focus="playing = move"
        @blur="leave(move)"
      >
        <span class="camera__shot" aria-hidden="true">
          <span :ref="keep(scenes, move)" class="camera__scene">
            <span class="camera__ground" />
            <span class="camera__sun" />
            <span class="camera__house" />
          </span>
          <span :ref="keep(subjects, move)" class="camera__subject" />
        </span>
        {{ t(`generation.camera.moves.${move}`) }}
      </RadioGroupItem>
    </RadioGroupRoot>
    <div v-if="choice && choice.move !== 'static'" class="camera__intensity">
      <span class="camera__label">{{ t('generation.camera.intensity') }}</span>
      <SliderControl
        :model-value="Math.round(choice.intensity * 100)"
        :min="0"
        :max="100"
        :step="5"
        :label="t('generation.camera.intensity')"
        @update:model-value="choice = { move: choice.move, intensity: $event / 100 }"
      />
      <span class="camera__value">{{ Math.round(choice.intensity * 100) }} %</span>
    </div>
  </div>
</template>

<style scoped>
.camera {
  display: grid;
  gap: 8px;
}

.camera--off {
  opacity: 0.5;
}

.camera__tiles {
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(auto-fill, minmax(104px, 1fr));
}

.camera__tile {
  display: grid;
  padding: 6px;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius);
  background: transparent;
  color: hsl(var(--fg));
  cursor: pointer;
  font-size: 0.75rem;
  gap: 4px;
  text-align: left;
}

.camera__tile--none {
  color: hsl(var(--muted));
  place-items: center;
}

.camera__tile:hover {
  background: hsl(var(--input) / 70%);
}

.camera__tile:focus-visible {
  box-shadow: 0 0 0 3px hsl(var(--accent) / 40%);
  outline: none;
}

.camera__tile[data-state='checked'] {
  border-color: hsl(var(--accent));
  background: hsl(var(--accent) / 14%);
}

.camera__tile[data-disabled] {
  cursor: not-allowed;
}

.camera__shot {
  position: relative;
  display: block;
  overflow: hidden;
  border-radius: var(--radius-sm);
  aspect-ratio: 16 / 9;
  background: hsl(var(--input));
}

.camera__scene {
  position: absolute;
  display: block;
  inset: -20%;
}

.camera__ground {
  position: absolute;
  top: 58%;
  right: 0;
  bottom: 0;
  left: 0;
  background: hsl(var(--muted) / 20%);
}

.camera__sun {
  position: absolute;
  top: 28%;
  left: 62%;
  width: 9%;
  border-radius: 50%;
  aspect-ratio: 1;
  background: hsl(var(--warning) / 70%);
}

.camera__house {
  position: absolute;
  top: 48%;
  left: 18%;
  width: 10%;
  height: 12%;
  background: hsl(var(--muted) / 30%);
}

.camera__subject {
  position: absolute;
  top: 40%;
  left: 44%;
  display: block;
  width: 12%;
  height: 34%;
  border-radius: 2px;
  background: hsl(var(--accent));
}

.camera__intensity {
  display: flex;
  align-items: center;
  font-size: 0.75rem;
  gap: 12px;
}

.camera__label {
  color: hsl(var(--muted));
}

.camera__value {
  width: 40px;
  font-variant-numeric: tabular-nums;
}
</style>
