<script setup lang="ts">
// A glass button that runs an action: its arrow floats apart as a droplet, melts back in while held or
// while the action runs, and splits off again once it is done. Its label changes letter by letter (idle,
// pending, done) and a screen reader hears each state. Values from the liquid-glass kit (see shared/glass).
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import GlassSwap from './GlassSwap.vue'
import { useGlassStage } from './GlassStage.vue'
import { drawElement, spinElement } from './shared/glass/motion'
import { ActionPart, type ActionState } from './shared/glass/parts/action-button'

const props = defineProps<{
  /** What the button says while idle, while the action runs and once it is done. */
  labels: { readonly idle: string; readonly pending: string; readonly success: string }
  /** The action; the button stays pending until the promise it returns settles, and says it is done if it resolves. */
  onAction: () => Promise<unknown> | void
}>()

// What the page sets on the component goes to its button, as on a button of its own.
defineOptions({ inheritAttrs: false })

const stage = useGlassStage()
const element = ref<HTMLButtonElement | null>(null)
const label = ref<HTMLSpanElement | null>(null)
const word = ref<HTMLSpanElement | null>(null)
const drop = ref<HTMLSpanElement | null>(null)
const spinning = ref<SVGSVGElement | null>(null)
const check = ref<SVGPathElement | null>(null)
const state = ref<ActionState>('idle')
const text = computed(() => props.labels[state.value])
let part: ActionPart | null = null
let remove = () => {}

/** The label's box follows the new word's width. */
function follow() {
  if (label.value && word.value) label.value.style.width = `${word.value.offsetWidth}px`
  part?.setState(state.value)
}

onMounted(() => {
  follow()
  if (element.value === null) return
  part = new ActionPart(stage, element.value)
  part.label = label.value
  part.drop = drop.value
  remove = stage.add(part)
})

onBeforeUnmount(() => {
  remove()
  part?.dispose()
  part = null
})

watch([state, () => props.labels], follow, { flush: 'post' })

// The droplet's icon in each state: an arrow, a turning arc, a check that draws itself.
watch(
  state,
  (now, _, onCleanup) => {
    if (now === 'pending' && spinning.value) onCleanup(spinElement(spinning.value))
    if (now === 'success' && check.value) drawElement(check.value)
  },
  { flush: 'post' },
)

watch(state, (now, _, onCleanup) => {
  if (now !== 'success') return
  const timer = window.setTimeout(() => {
    state.value = 'idle'
  }, 2400)
  onCleanup(() => clearTimeout(timer))
})

function run() {
  if (state.value !== 'idle') return
  state.value = 'pending'
  Promise.resolve()
    .then(() => props.onAction())
    .then(
      () => {
        state.value = 'success'
      },
      () => {
        state.value = 'idle'
      },
    )
}
</script>

<template>
  <span class="glass-action" data-glass-skip="">
    <button
      v-bind="$attrs"
      ref="element"
      type="button"
      class="glass-action__button"
      data-slot="glass-action-button"
      :data-state="state"
      :data-done="labels.success"
      :aria-busy="state === 'pending'"
      :aria-disabled="state !== 'idle'"
      @click="run"
    >
      <span ref="label" class="glass-action__label" aria-hidden="true">
        <span ref="word" class="glass-action__word">
          <GlassSwap :text="text" tempo="quick" />
        </span>
      </span>
      <span class="glass-action__room" aria-hidden="true" />
      <span ref="drop" class="glass-action__drop" aria-hidden="true">
        <GlassSwap :swap-key="state" tempo="quick">
          <svg
            v-if="state === 'pending'"
            ref="spinning"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M21 12a9 9 0 1 1-6.22-8.56" />
          </svg>
          <svg
            v-else-if="state === 'success'"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path ref="check" d="M4.5 12.75l6 6 9-13.5" />
          </svg>
          <svg
            v-else
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M4 12h14" />
            <path d="m11 5 7 7-7 7" />
          </svg>
        </GlassSwap>
      </span>
      <span class="glass-action__text">{{ text }}</span>
    </button>
    <span role="status" class="glass-action__text">{{ state === 'idle' ? '' : text }}</span>
  </span>
</template>

<style scoped>
.glass-action {
  position: relative;
  z-index: 2;
  display: inline-flex;
}

.glass-action__button {
  position: relative;
  display: inline-flex;
  height: 48px;
  align-items: center;
  padding: 0 42px 0 24px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: hsl(var(--fg));
  cursor: pointer;
  font-size: 15px;
  font-weight: 600;
  line-height: 1;
  outline: none;
  touch-action: none;
  transform-origin: center;
  user-select: none;
  white-space: nowrap;
}

.glass-action__button:focus-visible {
  outline: 2px solid hsl(var(--accent) / 70%);
  outline-offset: 2px;
}

[data-glass='css'] .glass-action__button,
[data-glass='wait'] .glass-action__button {
  background: hsl(var(--bg) / 60%);
  box-shadow: 0 0 0 1px hsl(var(--fg) / 10%);
}

.glass-action__label {
  display: inline-block;
  overflow: hidden;
  transition: width 300ms cubic-bezier(0.2, 0.8, 0.2, 1);
  white-space: nowrap;
}

.glass-action__word {
  display: inline-block;
}

/* The room the droplet takes while idle. */
.glass-action__room {
  display: inline-block;
  width: 36px;
  transition: width 300ms cubic-bezier(0.2, 0.8, 0.2, 1);
}

.glass-action__drop {
  position: absolute;
  top: 0;
  right: 0;
  display: grid;
  width: 48px;
  height: 48px;
  place-items: center;
  transition: translate 300ms cubic-bezier(0.2, 0.8, 0.2, 1);
}

.glass-action__drop svg {
  width: 18px;
  height: 18px;
}

.glass-action__button[data-state='pending'] .glass-action__room,
.glass-action__button[data-state='success'] .glass-action__room {
  width: 0;
}

.glass-action__button[data-state='pending'] .glass-action__drop,
.glass-action__button[data-state='success'] .glass-action__drop {
  translate: -3px 0;
}

/* Read by a screen reader, not shown. */
.glass-action__text {
  position: absolute;
  overflow: hidden;
  width: 1px;
  height: 1px;
  padding: 0;
  border: 0;
  margin: -1px;
  clip-path: inset(50%);
  white-space: nowrap;
}

@media (prefers-reduced-motion: reduce) {
  .glass-action__label,
  .glass-action__room,
  .glass-action__drop {
    transition: none;
  }
}
</style>
