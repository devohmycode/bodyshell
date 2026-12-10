<script setup lang="ts">
// The generation jobs in progress and done, shown the same for every provider. Each has a tile at the
// shape of the result, its state, the time spent or the usual time, the cost, the log to unfold, and
// Cancel, Retry and Remove. It follows a job queue (shared/job-queue.ts), which keeps the jobs across a
// reload; the adapters it sends through are in shared/provider-adapters.ts.
import {
  AudioLines,
  Ban,
  CircleAlert,
  Clapperboard,
  Image,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trash2,
  X,
} from '@lucide/vue'
import { computed, onScopeDispose, ref, shallowRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppCollapsible from '@/components/ui/AppCollapsible.vue'
import ProgressBar from '@/components/ui/ProgressBar.vue'
import { elapsedMs, formatDuration, jobAspect, type JobQueue, jobProgress } from './shared/job-queue'
import { isTerminal, type Job, type JobKind, type JobState } from './shared/jobs'

const props = defineProps<{
  queue: JobQueue
  /** Opens a result, from its tile. */
  onOpen?: (job: Job) => void
}>()

const { t, locale } = useI18n()
const jobs = shallowRef(props.queue.getJobs())
watch(
  () => props.queue,
  (queue, _, onCleanup) => {
    jobs.value = queue.getJobs()
    onCleanup(
      queue.subscribe(() => {
        jobs.value = queue.getJobs()
      }),
    )
  },
  { immediate: true },
)

const KIND_ICONS = { image: Image, video: Clapperboard, speech: AudioLines, render: Sparkles } satisfies Record<
  JobKind,
  unknown
>
const BADGES: Partial<Record<JobState, 'success' | 'danger' | 'warning' | 'outline'>> = {
  succeeded: 'success',
  failed: 'danger',
  blocked: 'warning',
  canceled: 'outline',
  draft: 'outline',
}
// The kinds of error the queue and the shipped adapters report, which have their own text.
const KNOWN_ERRORS = [
  'content_policy',
  'offline_failure',
  'interrupted',
  'no_adapter',
  'no_output',
  'no_voice',
  'lost',
  'store_failed',
]

const isActive = (job: Job) => !isTerminal(job.snapshot.state) && job.snapshot.state !== 'draft'
const active = computed(() => jobs.value.some(isActive))

// The time spent moves on every second while a job is in progress.
const now = ref(Date.now())
let timer: ReturnType<typeof setInterval> | undefined
watch(
  active,
  (running) => {
    clearInterval(timer)
    timer = undefined
    if (!running) return
    now.value = Date.now()
    timer = setInterval(() => {
      now.value = Date.now()
    }, 1000)
  },
  { immediate: true },
)
onScopeDispose(() => clearInterval(timer))

// A job that ends is told once; the jobs found ended at the start are not.
const news = shallowRef({ id: 0, text: '' })
let known = new Map(jobs.value.map((job) => [job.id, job.snapshot.state]))
watch(jobs, (list) => {
  const ended = list.filter(
    (job) => known.has(job.id) && known.get(job.id) !== job.snapshot.state && isTerminal(job.snapshot.state),
  )
  known = new Map(list.map((job) => [job.id, job.snapshot.state]))
  const last = ended[ended.length - 1]
  if (last !== undefined) {
    const kind = t(`generation.queue.kinds.${last.kind}`)
    news.value = {
      id: news.value.id + 1,
      text: t('generation.queue.ended', {
        kind,
        state: t(`generation.queue.states.${last.snapshot.state}`).toLocaleLowerCase(locale.value),
      }),
    }
  }
})

function visualOf(job: Job) {
  const { state, outputs } = job.snapshot
  const output = outputs?.[0]
  if (output === undefined || (state !== 'succeeded' && state !== 'finalizing')) return undefined
  return /^(image|video)\//.test(output.mediaType ?? '') ? output : undefined
}

function audioOf(job: Job) {
  return job.snapshot.state === 'succeeded'
    ? job.snapshot.outputs?.find((output) => output.mediaType?.startsWith('audio/'))
    : undefined
}

function facts(job: Job): string {
  const { state, queuePosition } = job.snapshot
  const time = formatDuration(elapsedMs(job, now.value))
  const list: string[] = []
  if (state === 'queued' && queuePosition !== undefined) list.push(t('generation.queue.queuePosition', queuePosition))
  if (isTerminal(state) && job.startedAt !== undefined) list.push(t('generation.queue.took', { time }))
  else if (isActive(job) && state !== 'queued') {
    list.push(
      job.expectedMs === undefined
        ? time
        : t('generation.queue.elapsedOf', { time, expected: formatDuration(job.expectedMs) }),
    )
  }
  if (job.cost !== undefined) {
    const amount = job.cost.amount.toLocaleString(locale.value)
    list.push(
      job.cost.unit === 'credits'
        ? t('generation.queue.credits', { amount }, job.cost.amount)
        : `${amount} ${job.cost.unit}`,
    )
  }
  return list.join(' · ')
}

/** What went wrong, and for a blocked job what it needs. */
function errorText(job: Job): string {
  const error = job.snapshot.error
  if (error === undefined) return ''
  const text =
    error.code !== undefined && KNOWN_ERRORS.includes(error.code)
      ? t(`generation.queue.errors.${error.code}`)
      : error.message
  return job.snapshot.state === 'blocked' ? `${text} ${t('generation.queue.blockedHint')}` : text
}

function progressOf(job: Job): number | null {
  const progress = jobProgress(job, now.value)
  return progress === null ? null : Math.round(progress * 100)
}
</script>

<script lang="ts">
// The queue and the adapters: the registry carries them with the list.
export { createJobQueue } from './shared/job-queue'
export {
  answerAdapterCall,
  bridgeAdapter,
  elevenLabsAdapter,
  falAdapter,
  offlineAdapter,
  replicateAdapter,
} from './shared/provider-adapters'
</script>

<template>
  <div class="generations">
    <p v-if="jobs.length === 0" class="generations__empty">{{ t('generation.queue.empty') }}</p>
    <ul v-else class="generations__list" :aria-label="t('generation.queue.list')">
      <li v-for="job in jobs" :key="job.id" class="generation">
        <component
          :is="job.snapshot.state === 'succeeded' && visualOf(job) && onOpen ? 'button' : 'div'"
          :type="job.snapshot.state === 'succeeded' && visualOf(job) && onOpen ? 'button' : undefined"
          :aria-label="
            job.snapshot.state === 'succeeded' && visualOf(job) && onOpen ? t('generation.queue.open') : undefined
          "
          :aria-hidden="job.snapshot.state === 'succeeded' && visualOf(job) && onOpen ? undefined : 'true'"
          class="generation__tile"
          :class="`generation__tile--${job.snapshot.state}`"
          :style="{ aspectRatio: String(Math.max(jobAspect(job), 0.75)) }"
          @click="job.snapshot.state === 'succeeded' && onOpen?.(job)"
        >
          <video
            v-if="visualOf(job)?.mediaType?.startsWith('video/')"
            :src="visualOf(job)?.url"
            muted
            loop
            playsinline
            preload="metadata"
            class="generation__media"
          />
          <img v-else-if="visualOf(job)" :src="visualOf(job)?.url" alt="" class="generation__media" />
          <span v-else class="generation__sign">
            <CircleAlert v-if="job.snapshot.state === 'failed'" :size="20" />
            <ShieldAlert v-else-if="job.snapshot.state === 'blocked'" :size="20" />
            <Ban v-else-if="job.snapshot.state === 'canceled'" :size="20" />
            <component :is="KIND_ICONS[job.kind]" v-else :size="20" />
          </span>
        </component>
        <div class="generation__body">
          <div class="generation__head">
            <span class="generation__title">
              {{ t(`generation.queue.kinds.${job.kind}`) }} · <span class="generation__model">{{ job.modelId }}</span>
            </span>
            <AppBadge :variant="BADGES[job.snapshot.state] ?? 'neutral'">{{
              t(`generation.queue.states.${job.snapshot.state}`)
            }}</AppBadge>
          </div>
          <p v-if="job.request?.prompt" class="generation__prompt">{{ job.request.prompt }}</p>
          <ProgressBar
            v-if="
              job.snapshot.state === 'starting' ||
              job.snapshot.state === 'running' ||
              job.snapshot.state === 'finalizing'
            "
            :model-value="progressOf(job)"
            :label="t('generation.queue.progress')"
          />
          <p v-if="facts(job) !== ''" class="generation__facts">{{ facts(job) }}</p>
          <p
            v-if="job.snapshot.error && (job.snapshot.state === 'failed' || job.snapshot.state === 'blocked')"
            class="generation__error"
            :class="{ 'generation__error--failed': job.snapshot.state === 'failed' }"
          >
            {{ errorText(job) }}
          </p>
          <audio v-if="audioOf(job)" controls :src="audioOf(job)?.url" preload="metadata" class="generation__audio" />
          <div class="generation__actions">
            <AppButton v-if="job.snapshot.state === 'draft'" variant="primary" size="sm" @click="queue.send(job.id)">
              <Sparkles :size="14" aria-hidden="true" />{{ t('generation.queue.send') }}
            </AppButton>
            <AppButton v-if="isActive(job)" size="sm" @click="queue.cancel(job.id)">
              <X :size="14" aria-hidden="true" />{{ t('generation.queue.cancel') }}
            </AppButton>
            <AppButton
              v-if="(job.snapshot.state === 'failed' || job.snapshot.state === 'canceled') && job.request"
              size="sm"
              @click="queue.retry(job.id)"
            >
              <RotateCcw :size="14" aria-hidden="true" />{{ t('generation.queue.retry') }}
            </AppButton>
            <AppButton
              v-if="isTerminal(job.snapshot.state) || job.snapshot.state === 'draft'"
              variant="ghost"
              size="sm"
              @click="queue.remove(job.id)"
            >
              <Trash2 :size="14" aria-hidden="true" />{{ t('generation.queue.remove') }}
            </AppButton>
          </div>
          <AppCollapsible
            v-if="job.snapshot.logs?.length"
            :title="t('generation.queue.logs', { n: job.snapshot.logs.length }, job.snapshot.logs.length)"
          >
            <pre class="generation__logs">{{ job.snapshot.logs.join('\n') }}</pre>
          </AppCollapsible>
        </div>
      </li>
    </ul>
    <div aria-live="polite" class="visually-hidden">
      <span v-if="news.text !== ''" :key="news.id">{{ news.text }}</span>
    </div>
  </div>
</template>

<style scoped>
.generations,
.generations__list {
  display: grid;
  gap: 8px;
}

.generations__list {
  padding: 0;
  margin: 0;
  list-style: none;
}

.generations__empty {
  padding: 16px;
  border: 1px dashed hsl(var(--line));
  border-radius: var(--radius);
  margin: 0;
  color: hsl(var(--muted));
  font-size: 0.85rem;
  text-align: center;
}

.generation {
  display: grid;
  align-items: start;
  padding: 12px;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius);
  background: hsl(var(--panel) / var(--panel-alpha, 100%));
  gap: 12px;
  grid-template-columns: auto minmax(0, 1fr);
}

.generation__tile {
  position: relative;
  width: 112px;
  overflow: hidden;
  padding: 0;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius-sm);
  background: hsl(var(--input));
  color: hsl(var(--muted));
}

button.generation__tile {
  cursor: pointer;
}

button.generation__tile:focus-visible {
  box-shadow: 0 0 0 3px hsl(var(--accent) / 40%);
  outline: none;
}

.generation__tile--draft {
  border-style: dashed;
  background: transparent;
}

.generation__tile--submitted,
.generation__tile--queued,
.generation__tile--starting,
.generation__tile--running {
  animation: generation-wait 1.6s ease-in-out infinite;
}

.generation__tile--failed {
  border-color: hsl(var(--danger) / 40%);
  background: hsl(var(--danger) / 10%);
  color: hsl(var(--danger));
}

.generation__tile--blocked {
  backdrop-filter: blur(4px);
  color: hsl(var(--fg));
}

.generation__tile--canceled {
  opacity: 0.6;
}

@keyframes generation-wait {
  50% {
    opacity: 0.55;
  }
}

@media (prefers-reduced-motion: reduce) {
  .generation__tile {
    animation: none;
  }
}

.generation__media {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.generation__sign {
  display: grid;
  width: 100%;
  height: 100%;
  place-items: center;
}

.generation__body {
  display: grid;
  min-width: 0;
  gap: 6px;
}

.generation__head {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 8px;
}

.generation__title {
  min-width: 0;
  flex: 1;
  overflow: hidden;
  font-size: 0.88rem;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.generation__model {
  color: hsl(var(--muted));
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 400;
}

.generation__prompt,
.generation__facts,
.generation__error {
  margin: 0;
}

.generation__prompt {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  color: hsl(var(--muted));
  font-size: 0.85rem;
  -webkit-line-clamp: 2;
}

.generation__facts {
  color: hsl(var(--muted));
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
}

.generation__error {
  font-size: 0.75rem;
}

.generation__error--failed {
  color: hsl(var(--danger));
}

.generation__audio {
  width: 100%;
  height: 32px;
}

.generation__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.generation__logs {
  max-height: 160px;
  overflow: auto;
  padding: 8px;
  border-radius: var(--radius-sm);
  margin: 0;
  background: hsl(var(--input));
  font-family: var(--font-mono);
  font-size: 0.75rem;
  white-space: pre-wrap;
}
</style>
