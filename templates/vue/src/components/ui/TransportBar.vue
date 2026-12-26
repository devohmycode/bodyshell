<script setup lang="ts">
// The bar that drives a player, video or sound. It plays and pauses, steps back and forward (a
// frame, or a tenth of a second), shows the position as a timecode to edit beside the length, and
// sets the speed and an A-B loop. Time controls stay disabled while the length is unknown. It drives
// any media clock (shared/media.ts), such as `useElementClock` gives for an element.
import { Check, ChevronDown, Pause, Play, Repeat, StepBack, StepForward, X } from '@lucide/vue'
import {
  DropdownMenuContent,
  DropdownMenuItemIndicator,
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuRoot,
  DropdownMenuTrigger,
  VisuallyHidden,
} from 'reka-ui'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/ui/AppButton.vue'
import { formatTimecode, type MediaClock, parseTimecode, PLAYBACK_RATES, stepTime } from './shared/media'
import { useClockState } from './shared/use-media-clock'
import './shared/popup.css'

const props = defineProps<{
  /** The clock of the player; null while there is none, when the bar is disabled. */
  clock: MediaClock | null
}>()

const { t, locale } = useI18n()
const state = useClockState(() => props.clock)
const typed = ref<string>()
const invalid = ref(false)
const known = computed(() => props.clock !== null && state.value.durationMs !== null)
const time = (ms: number) => formatTimecode(ms, state.value.fps)
const rateText = (rate: number) => t('player.transport.rateValue', { rate: rate.toLocaleString(locale.value) })

function togglePlay() {
  if (state.value.playing) props.clock?.pause()
  else void props.clock?.play().catch(() => undefined)
}

function step(direction: 1 | -1) {
  props.clock?.seek(stepTime(state.value.timeMs, state.value.fps, direction))
}

/** Moves to the timecode typed, or marks it wrong. */
function take(text: string) {
  const ms = parseTimecode(text, state.value.fps)
  if (ms === null) {
    invalid.value = true
    return
  }
  props.clock?.seek(ms)
  typed.value = undefined
  invalid.value = false
}

function onInput(event: Event) {
  typed.value = (event.target as HTMLInputElement).value
  invalid.value = false
}

function reset() {
  typed.value = undefined
  invalid.value = false
}

function setStart() {
  const { timeMs, loop, durationMs } = state.value
  props.clock?.setLoop({ startMs: timeMs, endMs: loop?.endMs ?? durationMs ?? timeMs })
}

function setEnd() {
  const { timeMs, loop } = state.value
  props.clock?.setLoop({ startMs: loop?.startMs ?? 0, endMs: timeMs })
}
</script>

<template>
  <div class="transport">
    <AppButton
      variant="ghost"
      size="icon"
      :aria-label="t('player.transport.stepBack')"
      :disabled="!known"
      @click="step(-1)"
    >
      <StepBack :size="16" />
    </AppButton>
    <AppButton
      variant="primary"
      size="icon"
      :aria-label="state.playing ? t('player.transport.pause') : t('player.transport.play')"
      :disabled="clock === null || state.status !== 'ready'"
      @click="togglePlay"
    >
      <Pause v-if="state.playing" :size="16" />
      <Play v-else :size="16" />
    </AppButton>
    <AppButton
      variant="ghost"
      size="icon"
      :aria-label="t('player.transport.stepForward')"
      :disabled="!known"
      @click="step(1)"
    >
      <StepForward :size="16" />
    </AppButton>
    <span class="transport__time">
      <input
        class="transport__field"
        :class="{ 'transport__field--invalid': invalid }"
        :aria-label="t('player.transport.position')"
        :aria-invalid="invalid || undefined"
        :disabled="!known"
        spellcheck="false"
        autocomplete="off"
        :value="typed ?? time(state.timeMs)"
        @focus="typed = time(state.timeMs)"
        @input="onInput"
        @keydown.enter.prevent="take(($event.target as HTMLInputElement).value)"
        @keydown.esc="reset"
        @blur="reset"
      />
      <span class="transport__length">/ {{ state.durationMs === null ? '--:--:--' : time(state.durationMs) }}</span>
    </span>
    <DropdownMenuRoot>
      <DropdownMenuTrigger as-child :disabled="clock === null">
        <AppButton variant="ghost" size="sm" :aria-label="t('player.transport.rate')" :disabled="clock === null">
          <span class="transport__rate">{{ rateText(state.rate) }}</span>
          <ChevronDown :size="14" aria-hidden="true" />
        </AppButton>
      </DropdownMenuTrigger>
      <DropdownMenuPortal>
        <DropdownMenuContent class="popup popup--menu" align="start" :side-offset="6">
          <DropdownMenuRadioGroup
            :model-value="String(state.rate)"
            @update:model-value="clock?.setRate(Number($event))"
          >
            <DropdownMenuRadioItem
              v-for="rate in PLAYBACK_RATES"
              :key="rate"
              class="popup__item transport__option"
              :value="String(rate)"
            >
              {{ rateText(rate) }}
              <DropdownMenuItemIndicator class="transport__check">
                <Check :size="14" aria-hidden="true" />
              </DropdownMenuItemIndicator>
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenuPortal>
    </DropdownMenuRoot>
    <span class="transport__loop">
      <AppButton
        variant="ghost"
        size="sm"
        :aria-label="t('player.transport.loopStart')"
        :disabled="!known"
        @click="setStart"
      >
        A
      </AppButton>
      <AppButton
        variant="ghost"
        size="sm"
        :aria-label="t('player.transport.loopEnd')"
        :disabled="!known"
        @click="setEnd"
      >
        B
      </AppButton>
      <template v-if="state.loop">
        <span class="transport__range">
          <Repeat :size="14" aria-hidden="true" />
          <VisuallyHidden>{{
            t('player.transport.loop', { start: time(state.loop.startMs), end: time(state.loop.endMs) })
          }}</VisuallyHidden>
          <span aria-hidden="true">{{ time(state.loop.startMs) }} – {{ time(state.loop.endMs) }}</span>
        </span>
        <AppButton
          variant="ghost"
          size="icon"
          :aria-label="t('player.transport.clearLoop')"
          @click="clock?.setLoop(null)"
        >
          <X :size="14" />
        </AppButton>
      </template>
    </span>
  </div>
</template>

<style scoped>
.transport {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.transport__time,
.transport__loop,
.transport__range {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.transport__loop {
  gap: 2px;
}

.transport__rate {
  font-variant-numeric: tabular-nums;
}

.transport__option {
  justify-content: space-between;
}

.transport__check {
  display: inline-flex;
  color: hsl(var(--accent));
}

.transport__field {
  width: calc(12ch + 20px);
  height: 28px;
  padding: 0 6px;
  border: 1px solid hsl(var(--field-line));
  border-radius: var(--radius-sm);
  background: hsl(var(--input) / 70%);
  color: hsl(var(--fg));
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
  outline: none;
  text-align: center;
}

.transport__field:focus-visible {
  border-color: hsl(var(--accent));
  box-shadow: 0 0 0 3px hsl(var(--accent) / 25%);
}

.transport__field:disabled {
  opacity: 0.5;
}

.transport__field--invalid {
  border-color: hsl(var(--danger));
}

.transport__length,
.transport__range {
  color: hsl(var(--muted));
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
}

.transport__range {
  padding: 0 4px;
}
</style>
