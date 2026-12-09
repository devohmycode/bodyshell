<script setup lang="ts">
// "The model is working", in one line: a dot and a label under a sweeping light, which walks
// through phases (Thinking, Searching, …) and settles on a check and the time it took. A pill or
// plain text.
// After the Thinking Loader of affectUI and the loading states of beUI (MIT).
import { Check } from '@lucide/vue'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import './shared/agent.css'

const props = withDefaults(
  defineProps<{
    /** What the agent does, step after step: "Thinking", "Reading the project"… */
    phases: string[]
    /** Milliseconds each phase stays on screen. */
    interval?: number
    /** Starts again from the first phase after the last one. */
    loop?: boolean
    /** True once the work is over: the loader says how long it took. */
    done?: boolean
    /** The seconds it took, when they are known. */
    duration?: number
    variant?: 'pill' | 'plain'
  }>(),
  {
    interval: 2200,
    variant: 'pill',
  },
)

const { t } = useI18n()

const index = ref(0)
let timer: number | undefined

function stop() {
  window.clearInterval(timer)
  timer = undefined
}

function start() {
  stop()
  if (props.done || props.phases.length < 2) return
  timer = window.setInterval(() => {
    if (index.value < props.phases.length - 1) index.value += 1
    else if (props.loop) index.value = 0
    else stop()
  }, props.interval)
}

watch(() => [props.done, props.phases.length, props.interval, props.loop], start, { immediate: true })
onBeforeUnmount(stop)

function formatSeconds(seconds: number) {
  if (seconds < 60) return `${seconds} s`
  const rest = seconds % 60
  return rest === 0 ? `${Math.floor(seconds / 60)} min` : `${Math.floor(seconds / 60)} min ${rest} s`
}

const doneText = computed(() =>
  props.duration === undefined
    ? t('agents.thought.done')
    : t('agents.thought.doneFor', { duration: formatSeconds(props.duration) }),
)
</script>

<template>
  <span class="thinking" :class="`thinking--${variant}`" role="status" :data-done="done ? '' : undefined">
    <template v-if="done">
      <Check class="thinking__check" :size="13" :stroke-width="3" aria-hidden="true" />
      {{ doneText }}
    </template>
    <template v-else>
      <span class="thinking__dot" aria-hidden="true" />
      <span :key="index" class="shimmer thinking__phase">{{ phases[index] }}</span>
    </template>
  </span>
</template>

<style scoped>
.thinking {
  display: inline-flex;
  max-width: 100%;
  align-items: center;
  color: hsl(var(--muted));
  font-size: 0.84rem;
  gap: 8px;
}

.thinking--pill {
  padding: 4px 12px 4px 10px;
  border: 1px solid hsl(var(--line));
  border-radius: 999px;
  background: hsl(var(--panel) / var(--panel-alpha));
}

.thinking__dot {
  width: 7px;
  height: 7px;
  flex: 0 0 auto;
  border-radius: 50%;
  background: hsl(var(--accent));
  animation: thinking-pulse 1.2s ease-in-out infinite;
}

.thinking__phase {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.thinking__check {
  color: hsl(var(--success));
}

@keyframes thinking-pulse {
  50% {
    opacity: 0.35;
    transform: scale(0.75);
  }
}

@media (prefers-reduced-motion: reduce) {
  .thinking__dot {
    animation: none;
  }
}
</style>
