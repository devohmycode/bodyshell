<script setup lang="ts">
// The model's reasoning, folded under one line that shimmers while it streams and then says how
// long it took. It opens as the stream starts and folds a moment after it ends, unless the reader
// has used it.
// After the Reasoning of assistant-ui (MIT) and of AI Elements and AI Elements Vue (Apache 2.0).
import { Brain, ChevronDown } from '@lucide/vue'
import { CollapsibleContent, CollapsibleRoot, CollapsibleTrigger } from 'reka-ui'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import './shared/agent.css'

const props = withDefaults(
  defineProps<{
    /** True while the reasoning is still being written. */
    streaming?: boolean
    /** The seconds it took; without it, the block times the stream itself. */
    duration?: number
    /** Folds the block a moment after the stream ends. */
    autoClose?: boolean
  }>(),
  {
    autoClose: true,
  },
)

const { t } = useI18n()

const open = defineModel<boolean>('open', { default: false })

// Once the reader has used the trigger, the block no longer moves by itself.
let touched = false
let startedAt: number | undefined
let timer: number | undefined
const measured = ref<number>()

function toggle(next: boolean) {
  touched = true
  open.value = next
}

watch(
  () => props.streaming,
  (streaming) => {
    window.clearTimeout(timer)
    if (streaming) {
      startedAt = performance.now()
      if (!touched) open.value = true
      return
    }
    if (startedAt === undefined) return
    measured.value = Math.max(1, Math.round((performance.now() - startedAt) / 1000))
    startedAt = undefined
    if (!props.autoClose || touched) return
    timer = window.setTimeout(() => {
      if (!touched) open.value = false
    }, 900)
  },
  { immediate: true },
)

onBeforeUnmount(() => window.clearTimeout(timer))

function formatSeconds(seconds: number) {
  if (seconds < 60) return `${seconds} s`
  const rest = seconds % 60
  return rest === 0 ? `${Math.floor(seconds / 60)} min` : `${Math.floor(seconds / 60)} min ${rest} s`
}

const title = computed(() => {
  const seconds = props.duration ?? measured.value
  return seconds === undefined
    ? t('agents.thought.done')
    : t('agents.thought.doneFor', { duration: formatSeconds(seconds) })
})
</script>

<template>
  <CollapsibleRoot class="reasoning" :open="open" :data-streaming="streaming ? '' : undefined" @update:open="toggle">
    <CollapsibleTrigger class="reasoning__trigger">
      <Brain class="reasoning__icon" :size="14" aria-hidden="true" />
      <span v-if="streaming" class="reasoning__title shimmer">{{ t('agents.thought.working') }}</span>
      <span v-else class="reasoning__title">{{ title }}</span>
      <ChevronDown class="fold-chevron" :size="14" aria-hidden="true" />
    </CollapsibleTrigger>
    <CollapsibleContent class="fold">
      <!-- The reasoning's text. -->
      <div class="reasoning__text" :aria-busy="streaming">
        <slot />
      </div>
    </CollapsibleContent>
  </CollapsibleRoot>
</template>

<style scoped>
.reasoning {
  display: grid;
  font-size: 0.88rem;
  grid-template-columns: minmax(0, 1fr);
}

.reasoning__trigger {
  display: flex;
  width: fit-content;
  max-width: 100%;
  align-items: center;
  padding: 2px 0;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: hsl(var(--muted));
  gap: 6px;
}

.reasoning__trigger:hover {
  color: hsl(var(--fg));
}

.reasoning__icon {
  flex: 0 0 auto;
}

.reasoning__title {
  overflow: hidden;
  font-variant-numeric: tabular-nums;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.reasoning__text {
  padding-left: 14px;
  border-left: 1px solid hsl(var(--line));
  margin: 6px 0 0 6px;
  color: hsl(var(--muted));
  line-height: 1.6;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
</style>
