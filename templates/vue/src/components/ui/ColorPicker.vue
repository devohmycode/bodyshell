<script setup lang="ts">
// A colour chosen from a swatch button that opens a card: an area for saturation and brightness,
// sliders for the hue and (with `alpha`) the opacity, a field for hex or `rgb()`, and named presets.
// The area and the sliders follow the pointer, dragged past the card's edge too, or the keys; the
// presets are a radio group. The value is a lowercase hex string; the pure part is
// `shared/color.ts`. After the ColorPicker of the Bodyshell React template.
import { PopoverContent, PopoverPortal, PopoverRoot, PopoverTrigger } from 'reka-ui'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { type Hsva, hsvOf, hsvToHex, hueName, moveArea, moveSlider, readColor, rgbToHsv } from './shared/color'
import './shared/popup.css'

export interface ColorPreset {
  value: string
  /** The name a screen reader says. */
  label: string
}

const props = withDefaults(
  defineProps<{
    /** What the colour is for: names the button ("Accent: #0190FE") and the card. */
    label: string
    /** The opacity slider; without it, a value's opacity is dropped. */
    alpha?: boolean
    presets?: ColorPreset[]
    /** The hex beside the swatch; off, a square swatch button. */
    showValue?: boolean
    align?: 'start' | 'center' | 'end'
    side?: 'top' | 'bottom'
    disabled?: boolean
  }>(),
  {
    presets: () => [],
    showValue: true,
    align: 'start',
    side: 'bottom',
  },
)

/** Lowercase hex; `#rgb` and `rgb()` are read too. It changes while dragging too. */
const model = defineModel<string>({ required: true })

const { t } = useI18n()

const hex = computed(() => hsvToHex(hsvOf(model.value), props.alpha))
// The colour as the card holds it: its hue survives a grey, which hex forgets.
const held = ref<{ hex: string; color: Hsva }>({ hex: hex.value, color: hsvOf(model.value) })
const color = computed(() => (held.value.hex === hex.value ? held.value.color : hsvOf(model.value, held.value.color.h)))
const solid = computed(() => hsvToHex({ ...color.value, a: 1 }, false))
const saturation = computed(() => Math.round(color.value.s * 100))
const brightness = computed(() => Math.round(color.value.v * 100))

function change(next: Hsva) {
  const nextHex = hsvToHex(next, props.alpha)
  held.value = { hex: nextHex, color: next }
  if (nextHex !== hex.value) model.value = nextHex
}

type Move = (event: PointerEvent, box: HTMLElement) => void

/** Where a pointer is in a box, from 0 to 1 across and down, held to the box. */
function placeIn(event: PointerEvent, box: HTMLElement) {
  const rect = box.getBoundingClientRect()
  return {
    x: Math.min(1, Math.max(0, (event.clientX - rect.left) / Math.max(1, rect.width))),
    y: Math.min(1, Math.max(0, (event.clientY - rect.top) / Math.max(1, rect.height))),
  }
}

/** A press starts following the pointer until it is let go, wherever it goes. */
function press(event: PointerEvent, move: Move) {
  if (event.button !== 0) return
  const box = event.currentTarget as HTMLElement
  box.setPointerCapture(event.pointerId)
  box.focus({ preventScroll: true })
  move(event, box)
}

function follow(event: PointerEvent, move: Move) {
  const box = event.currentTarget as HTMLElement
  if (box.hasPointerCapture(event.pointerId)) move(event, box)
}

const area = ref<HTMLElement | null>(null)

const pointArea: Move = (event, box) => {
  const { x, y } = placeIn(event, box)
  change({ ...color.value, s: x, v: 1 - y })
}

function onAreaKey(event: KeyboardEvent) {
  const next = moveArea(color.value, event.key, event.shiftKey)
  if (next === undefined) return
  event.preventDefault()
  change(next)
}

/** The card opens with the focus on the area. */
function focusArea(event: Event) {
  event.preventDefault()
  area.value?.focus()
}

interface Strip {
  key: string
  label: string
  value: number
  max: number
  text: string
  background: string
  apply: (value: number) => void
}

const strips = computed<Strip[]>(() => {
  const hue = Math.round(color.value.h)
  const opacity = Math.round(color.value.a * 100)
  const list: Strip[] = [
    {
      key: 'hue',
      label: t('controls.colorPicker.hue'),
      value: color.value.h,
      max: 360,
      text: `${hue}°, ${t(`controls.colorPicker.hues.${hueName(hue)}`)}`,
      background: 'linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)',
      apply: (h) => change({ ...color.value, h }),
    },
  ]
  if (props.alpha) {
    list.push({
      key: 'opacity',
      label: t('controls.colorPicker.opacity'),
      value: opacity,
      max: 100,
      text: `${opacity}%`,
      background: `linear-gradient(to right, transparent, ${solid.value}), repeating-conic-gradient(#ccc 0 25%, #fff 0 50%) 0 0 / 8px 8px`,
      apply: (a) => change({ ...color.value, a: a / 100 }),
    })
  }
  return list
})

const pointStrip =
  (strip: Strip): Move =>
  (event, box) =>
    strip.apply(Math.round(placeIn(event, box).x * strip.max))

function onStripKey(strip: Strip, event: KeyboardEvent) {
  const next = moveSlider(Math.round(strip.value), event.key, event.shiftKey, 0, strip.max)
  if (next === undefined) return
  event.preventDefault()
  strip.apply(next)
}

const typed = ref<string>()
const invalid = ref(false)

function take(text: string, onEnter: boolean) {
  const read = readColor(text)
  // Six or eight digits and rgb() go as they are typed; a short hex waits for Enter.
  const whole = /^#?(?:[0-9a-f]{6}|[0-9a-f]{8})$/i.test(text.trim()) || /^rgba?\(/i.test(text.trim())
  if (read !== undefined && (onEnter || whole)) {
    invalid.value = false
    change(rgbToHsv(read, props.alpha ? read.a : 1, color.value.h))
    if (onEnter) typed.value = undefined
  } else if (onEnter) {
    invalid.value = true
  }
}

function onFieldInput(event: Event) {
  const text = (event.target as HTMLInputElement).value
  typed.value = text
  invalid.value = false
  take(text, false)
}

function onFieldBlur() {
  typed.value = undefined
  invalid.value = false
}

const chosen = computed(() => props.presets.findIndex((preset) => preset.value.toLowerCase() === hex.value))
const presetButtons = ref<(HTMLButtonElement | null)[]>([])

function keepPreset(index: number, element: unknown) {
  presetButtons.value[index] = element instanceof HTMLButtonElement ? element : null
}

function choose(preset: ColorPreset) {
  const read = readColor(preset.value)
  if (read !== undefined) change(rgbToHsv(read, props.alpha ? read.a : 1, color.value.h))
}

function onPresetKey(index: number, event: KeyboardEvent) {
  const step =
    event.key === 'ArrowRight' || event.key === 'ArrowDown'
      ? 1
      : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
        ? -1
        : 0
  if (step === 0) return
  event.preventDefault()
  const next = (index + step + props.presets.length) % props.presets.length
  presetButtons.value[next]?.focus()
  presetButtons.value[next]?.click()
}
</script>

<template>
  <PopoverRoot>
    <PopoverTrigger
      class="color-button"
      :class="{ 'color-button--square': !showValue && !$slots.default }"
      :disabled="disabled"
      :aria-label="`${label}: ${hex.toUpperCase()}`"
    >
      <span
        class="color-button__swatch"
        aria-hidden="true"
        :style="{
          background: `linear-gradient(${hex}, ${hex}), repeating-conic-gradient(#ccc 0 25%, #fff 0 50%) 0 0 / 6px 6px`,
        }"
      />
      <!-- The default slot replaces the hex after the swatch. -->
      <slot>
        <span v-if="showValue" class="color-button__hex">{{ hex }}</span>
      </slot>
    </PopoverTrigger>
    <PopoverPortal>
      <PopoverContent
        class="popup popup--panel"
        :side="side"
        :align="align"
        :side-offset="6"
        :aria-label="label"
        @open-auto-focus="focusArea"
      >
        <!-- The card is a child of the popover: its scoped styles do not reach the popover's own box. -->
        <div class="color-card">
          <div
            ref="area"
            class="color-card__area"
            role="slider"
            tabindex="0"
            :aria-label="t('controls.colorPicker.area')"
            aria-valuemin="0"
            aria-valuemax="100"
            :aria-valuenow="saturation"
            :aria-valuetext="t('controls.colorPicker.areaValue', { saturation, brightness })"
            :style="{
              background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent), hsl(${color.h} 100% 50%)`,
            }"
            @pointerdown="press($event, pointArea)"
            @pointermove="follow($event, pointArea)"
            @keydown="onAreaKey"
          >
            <span
              class="color-card__thumb"
              :style="{ left: `${color.s * 100}%`, top: `${(1 - color.v) * 100}%`, background: solid }"
            />
          </div>
          <div
            v-for="strip in strips"
            :key="strip.key"
            class="color-card__strip"
            role="slider"
            tabindex="0"
            :aria-label="strip.label"
            aria-orientation="horizontal"
            aria-valuemin="0"
            :aria-valuemax="strip.max"
            :aria-valuenow="Math.round(strip.value)"
            :aria-valuetext="strip.text"
            :style="{ background: strip.background }"
            @pointerdown="press($event, pointStrip(strip))"
            @pointermove="follow($event, pointStrip(strip))"
            @keydown="onStripKey(strip, $event)"
          >
            <span class="color-card__thumb" :style="{ left: `${(strip.value / strip.max) * 100}%`, top: '50%' }" />
          </div>
          <input
            class="color-card__field"
            :class="{ 'color-card__field--invalid': invalid }"
            :aria-label="t('controls.colorPicker.field')"
            :aria-invalid="invalid || undefined"
            spellcheck="false"
            autocomplete="off"
            :value="typed ?? hex"
            @input="onFieldInput"
            @keydown.enter.prevent="take(($event.target as HTMLInputElement).value, true)"
            @blur="onFieldBlur"
          />
          <div
            v-if="presets.length > 0"
            class="color-card__presets"
            role="radiogroup"
            :aria-label="t('controls.colorPicker.presets')"
          >
            <button
              v-for="(preset, index) in presets"
              :key="preset.value"
              :ref="(element) => keepPreset(index, element)"
              class="color-card__preset"
              :class="{ 'color-card__preset--checked': index === chosen }"
              type="button"
              role="radio"
              :aria-checked="index === chosen"
              :aria-label="preset.label"
              :title="preset.label"
              :tabindex="(chosen === -1 ? index === 0 : index === chosen) ? 0 : -1"
              :style="{ background: preset.value }"
              @click="choose(preset)"
              @keydown="onPresetKey(index, $event)"
            />
          </div>
        </div>
      </PopoverContent>
    </PopoverPortal>
  </PopoverRoot>
</template>

<style scoped>
.color-button {
  display: inline-flex;
  height: 32px;
  align-items: center;
  padding: 0 6px;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius-sm);
  background: hsl(var(--input) / 70%);
  color: hsl(var(--fg));
  font-size: 0.78rem;
  gap: 8px;
  transition: background 0.15s ease-out;
}

.color-button:hover:not(:disabled) {
  background: hsl(var(--panel) / 90%);
}

.color-button:focus-visible {
  outline: 2px solid hsl(var(--accent));
  outline-offset: 2px;
}

.color-button:disabled {
  opacity: 0.5;
}

.color-button--square {
  width: 32px;
  justify-content: center;
  padding: 0;
}

.color-button__swatch {
  width: 20px;
  height: 20px;
  flex: 0 0 auto;
  border-radius: 4px;
  box-shadow: inset 0 0 0 1px hsl(var(--fg) / 15%);
}

.color-button__hex {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}

.color-card {
  display: grid;
  width: 264px;
  max-width: calc(100vw - 16px);
  gap: 10px;
}

.color-card__area {
  position: relative;
  height: 144px;
  border-radius: var(--radius-sm);
  cursor: crosshair;
  outline: none;
  touch-action: none;
}

.color-card__strip {
  position: relative;
  height: 12px;
  border-radius: 999px;
  cursor: pointer;
  outline: none;
  touch-action: none;
}

.color-card__area:focus-visible,
.color-card__strip:focus-visible {
  box-shadow: 0 0 0 2px hsl(var(--accent) / 60%);
}

.color-card__thumb {
  position: absolute;
  width: 16px;
  height: 16px;
  border: 2px solid white;
  border-radius: 50%;
  box-shadow: 0 0 0 1px rgb(0 0 0 / 40%);
  pointer-events: none;
  transform: translate(-50%, -50%);
}

.color-card__field {
  height: 32px;
  padding: 0 8px;
  border: 1px solid hsl(var(--field-line));
  border-radius: var(--radius-sm);
  background: hsl(var(--bg));
  color: hsl(var(--fg));
  font-family: var(--font-mono);
  font-size: 0.75rem;
  outline: none;
}

.color-card__field:focus {
  border-color: hsl(var(--accent));
}

.color-card__field--invalid {
  border-color: hsl(var(--danger));
}

.color-card__presets {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.color-card__preset {
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: var(--radius-sm);
  box-shadow: inset 0 0 0 1px hsl(var(--fg) / 15%);
  cursor: pointer;
}

.color-card__preset--checked {
  box-shadow: 0 0 0 2px hsl(var(--fg));
}

.color-card__preset:focus-visible {
  outline: 2px solid hsl(var(--accent));
  outline-offset: 2px;
}

@media (pointer: coarse) {
  .color-card__area {
    height: 176px;
  }

  .color-card__strip {
    height: 20px;
  }

  .color-card__thumb {
    width: 20px;
    height: 20px;
  }

  .color-card__preset {
    width: 32px;
    height: 32px;
  }
}
</style>
