<script setup lang="ts">
// The gallery's generation sections: the composer with its models, its parameters and its presets,
// and the queue of jobs it feeds. Every model runs on the offline adapter, which goes through every
// state without a provider or a key. The jobs are kept in the browser: reload the page while one runs
// and it resumes.
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/ui/AppButton.vue'
import CameraPresets from '@/components/ui/CameraPresets.vue'
import GenerationComposer from '@/components/ui/GenerationComposer.vue'
import GenerationParams from '@/components/ui/GenerationParams.vue'
import GenerationQueue, { createJobQueue, offlineAdapter } from '@/components/ui/GenerationQueue.vue'
import ModelPicker from '@/components/ui/ModelPicker.vue'
import ReferenceSlots, { type ReferenceImage } from '@/components/ui/ReferenceSlots.vue'
import StylePresets, { type StyleOption } from '@/components/ui/StylePresets.vue'
import SwitchControl from '@/components/ui/SwitchControl.vue'
import {
  defaultSettings,
  fitSettings,
  type GenerationModel,
  type GenerationSettings,
  takes,
} from '@/components/ui/shared/generation'
import { type GenerationRequest, isTerminal } from '@/components/ui/shared/jobs'
import {
  isSending,
  type ReferenceMode,
  type ReferenceRole,
  type ReferenceSet,
  withReferences,
} from '@/components/ui/shared/references'
import { JOBS_KEY } from '@/appearance/defaults'
import GallerySection from './GallerySection.vue'

/** A catalogue of made-up models, all run by the offline adapter. */
const STUDIO_VIDEO: GenerationModel = {
  id: 'studio-video',
  label: 'Studio Video',
  provider: 'gallery.generate.offline',
  adapter: 'offline',
  description: 'gallery.generate.descriptions.studioVideo',
  modes: ['text-to-video', 'image-to-video'],
  aspectRatios: ['16:9', '9:16', '1:1'],
  resolutions: ['720p', '1080p'],
  durations: [4, 6, 8],
  seed: true,
  frameRates: [24, 30],
  camera: true,
  references: ['start', 'end', 'character', 'style', 'subject'],
  maxPromptLength: 400,
  pricing: { amount: 12, unit: 'credits', per: 'second', resolutionFactors: { '1080p': 2 } },
}

/** The catalogue, with message keys where the models' texts go: `models` translates them. */
const MODELS: GenerationModel[] = [
  STUDIO_VIDEO,
  {
    id: 'studio-video-fast',
    label: 'Studio Video Fast',
    provider: 'gallery.generate.offline',
    adapter: 'offline',
    description: 'gallery.generate.descriptions.studioVideoFast',
    modes: ['text-to-video'],
    aspectRatios: ['16:9', '9:16'],
    resolutions: ['480p', '720p'],
    durations: [4, 5],
    references: ['start'],
    pricing: { amount: 4, unit: 'credits', per: 'second' },
  },
  {
    id: 'legacy-video',
    label: 'Legacy Video',
    provider: 'gallery.generate.offline',
    adapter: 'offline',
    status: 'deprecated',
    modes: ['text-to-video'],
    aspectRatios: ['16:9'],
    durations: [5, 10],
    pricing: { amount: 8, unit: 'credits', per: 'second' },
  },
  {
    id: 'cinema-video',
    label: 'Cinema Video',
    provider: 'gallery.generate.offline',
    adapter: 'offline',
    status: 'paid',
    modes: ['text-to-video'],
    durations: [8, 15],
  },
  {
    id: 'retired-video',
    label: 'Retired Video',
    provider: 'gallery.generate.offline',
    adapter: 'offline',
    status: 'unavailable',
    modes: ['text-to-video'],
  },
  {
    id: 'studio-image',
    label: 'Studio Image',
    provider: 'gallery.generate.offline',
    adapter: 'offline',
    description: 'gallery.generate.descriptions.studioImage',
    modes: ['text-to-image', 'image-to-image'],
    aspectRatios: ['21:9', '16:9', '4:3', '1:1', '3:4', '9:16'],
    maxCount: 4,
    seed: true,
    styles: true,
    references: ['character', 'style', 'subject'],
    pricing: { amount: 1, unit: 'credits', per: 'output' },
  },
  {
    id: 'studio-voice',
    label: 'Studio Voice',
    provider: 'gallery.generate.offline',
    adapter: 'offline',
    modes: ['text-to-speech'],
    pricing: { amount: 0.5, unit: 'credits', per: 'output' },
  },
]

/** A drawing to drag into a slot, as a gallery of results would give one. */
function sample(hue: number, wide: boolean): string {
  const [width, height] = wide ? [160, 90] : [120, 120]
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="hsl(${hue} 50% 40%)"/>` +
    `<circle cx="${width * 0.7}" cy="${height * 0.35}" r="${height * 0.12}" fill="hsl(${(hue + 40) % 360} 70% 70%)"/></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

const SAMPLES: ReferenceImage[] = [
  { url: sample(200, true), name: 'harbour.svg', type: 'image/svg+xml' },
  { url: sample(20, false), name: 'lantern.svg', type: 'image/svg+xml' },
  { url: sample(280, false), name: 'portrait.svg', type: 'image/svg+xml' },
]

const { t, te } = useI18n()

/** The models, their provider and descriptions in the language of the moment. */
const models = computed<GenerationModel[]>(() =>
  MODELS.map(({ description, ...model }) => ({
    ...model,
    provider: t(model.provider),
    ...(description === undefined ? {} : { description: t(description) }),
  })),
)

const STYLES = ['watercolour', 'film-noir', 'grain', 'pastel', 'neon'] as const
const styles = computed<StyleOption[]>(() => STYLES.map((id) => ({ id, label: t(`gallery.generate.styles.${id}`) })))

// The requests the queue's buttons send, their prompts written when they are sent.
const image = (): GenerationRequest => ({
  kind: 'image',
  modelId: 'offline-image',
  prompt: t('gallery.generate.prompts.image'),
  params: { aspect_ratio: '1:1' },
})
const video = (): GenerationRequest => ({
  kind: 'video',
  modelId: 'offline-video',
  prompt: t('gallery.generate.prompts.video'),
  params: { aspect_ratio: '16:9' },
})
const speech = (): GenerationRequest => ({
  kind: 'speech',
  modelId: 'offline-voice',
  prompt: t('gallery.generate.prompts.speech'),
})
const failing = () => {
  const request = video()
  return { ...request, params: { ...request.params, outcome: 'failed' } }
}
const blockedImage = () => {
  const request = image()
  return { ...request, params: { ...request.params, outcome: 'blocked' } }
}
// In an app, the adapters of fal, Replicate or ElevenLabs run where the keys are; the page reaches
// them with bridgeAdapter.
const queue = createJobQueue({ adapters: [offlineAdapter()], storage: localStorage, key: JOBS_KEY })
onMounted(() => queue.resume())
onBeforeUnmount(() => queue.dispose())
const jobs = shallowRef(queue.getJobs())
onBeforeUnmount(
  queue.subscribe(() => {
    jobs.value = queue.getJobs()
  }),
)

const settings = ref<GenerationSettings>({
  ...defaultSettings(STUDIO_VIDEO),
  prompt: t('gallery.generate.prompts.settings'),
})
const model = computed(() => models.value.find((candidate) => candidate.id === settings.value.modelId))
const refuse = ref(false)
const references = ref<ReferenceSet>([])
const referenceMode = ref<ReferenceMode>('images')
const RULES = { accept: ['image/*'], maxSize: 5 * 1024 * 1024, noFaces: ['start', 'end'] as ReferenceRole[] }
const sent = ref<string | null>(null)

// The reason moderation gave for the last request, in the page's language when it is known.
const blocked = computed(() => {
  const last = jobs.value.find((job) => job.id === sent.value)
  const error = last?.snapshot.state === 'blocked' ? last.snapshot.error : undefined
  if (error === undefined) return null
  const key = `generation.queue.errors.${error.code ?? ''}`
  return error.code !== undefined && te(key) ? t(key) : error.message
})

function generate(request: GenerationRequest, chosen: GenerationModel) {
  const guided = withReferences(request, references.value, referenceMode.value, chosen.references ?? [])
  const sentRequest = refuse.value ? { ...guided, params: { ...guided.params, outcome: 'blocked' } } : guided
  sent.value = queue.submit(
    sentRequest,
    chosen.adapter,
    chosen.expectedMs === undefined ? {} : { expectedMs: chosen.expectedMs },
  )
}

async function improve(prompt: string): Promise<string> {
  await new Promise((resolve) => setTimeout(resolve, 600))
  return t('gallery.generate.improved', { prompt: prompt.trim() })
}

async function detectFace(image: ReferenceImage): Promise<boolean> {
  await new Promise((resolve) => setTimeout(resolve, 500))
  return /portrait|face|selfie/i.test(image.name)
}

/** An image made for a slot by the offline adapter: its job goes through the queue. */
function generateReference(role: ReferenceRole): Promise<ReferenceImage> {
  return new Promise((resolve, reject) => {
    const frame = role === 'start' || role === 'end'
    const id = queue.submit(
      {
        kind: 'image',
        modelId: 'offline-image',
        prompt: t('gallery.generate.referencePrompt', {
          role: t(`generation.references.roles.${role}`),
          prompt: settings.value.prompt,
        }),
        params: { aspect_ratio: frame ? '16:9' : '1:1' },
      },
      'offline',
    )
    const leave = queue.subscribe(() => {
      const job = queue.getJobs().find((candidate) => candidate.id === id)
      if (job === undefined || !isTerminal(job.snapshot.state)) return
      leave()
      const output = job.snapshot.outputs?.[0]
      if (job.snapshot.state === 'succeeded' && output !== undefined)
        resolve({
          url: output.url,
          name: `${role}.svg`,
          ...(output.mediaType === undefined ? {} : { type: output.mediaType }),
        })
      else reject(new Error(job.snapshot.error?.message ?? job.snapshot.state))
    })
  })
}

function onSampleDrag(event: DragEvent, image: ReferenceImage) {
  event.dataTransfer?.setData('application/x-generation-reference', JSON.stringify(image))
  event.dataTransfer?.setData('text/uri-list', image.url)
  if (event.dataTransfer) event.dataTransfer.effectAllowed = 'copy'
}

function pickModel(id: string) {
  const chosen = models.value.find((candidate) => candidate.id === id)
  if (chosen !== undefined) settings.value = fitSettings(settings.value, chosen).settings
}
</script>

<template>
  <div class="stack">
    <GallerySection :title="t('gallery.generate.sections.composer')" files="GenerationComposer">
      <!-- @bodyshell-example generation-composer -->
      <GenerationComposer
        v-model="settings"
        :models="models"
        :improve="improve"
        :blocked="blocked"
        :balance="{ amount: 150, unit: 'credits' }"
        :busy="isSending(references, referenceMode)"
        @generate="generate"
      />
      <!-- @bodyshell-example-end -->
      <div class="gallery-row">
        <SwitchControl v-model="refuse" :label="t('gallery.generate.refuse')" />
        <span aria-hidden="true">{{ t('gallery.generate.refuse') }}</span>
      </div>
      <p class="gallery-note">{{ t('gallery.generate.balance') }}</p>
    </GallerySection>

    <GallerySection :title="t('gallery.generate.sections.references')" files="ReferenceSlots">
      <!-- @bodyshell-example reference-slots -->
      <ReferenceSlots
        v-model="references"
        v-model:mode="referenceMode"
        :roles="model?.references ?? []"
        :model="model?.label ?? ''"
        :rules="RULES"
        :detect-face="detectFace"
        :generate="generateReference"
      />
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">{{ t('gallery.generate.drag') }}</p>
      <div class="gallery-row">
        <img
          v-for="image in SAMPLES"
          :key="image.name"
          :src="image.url"
          :alt="image.name"
          draggable="true"
          class="sample"
          @dragstart="onSampleDrag($event, image)"
        />
      </div>
      <p class="gallery-note">{{ t('gallery.generate.ready') }}</p>
    </GallerySection>

    <GallerySection :title="t('gallery.generate.sections.models')" files="ModelPicker">
      <!-- @bodyshell-example model-picker -->
      <ModelPicker :model-value="settings.modelId" :models="models" @update:model-value="pickModel" />
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">{{ t('gallery.generate.catalogue') }}</p>
    </GallerySection>

    <GallerySection v-if="model" :title="t('gallery.generate.sections.params')" files="GenerationParams">
      <!-- @bodyshell-example generation-params -->
      <GenerationParams :model="model" :settings="settings" @change="settings = { ...settings, ...$event }" />
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">{{ t('gallery.generate.greyed', { model: model.label }) }}</p>
    </GallerySection>

    <GallerySection v-if="model" :title="t('gallery.generate.sections.camera')" files="CameraPresets">
      <!-- @bodyshell-example camera-presets -->
      <CameraPresets v-model="settings.camera" :disabled="!takes(model, 'camera')" />
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">{{ t('gallery.generate.cameraNote') }}</p>
    </GallerySection>

    <GallerySection v-if="model" :title="t('gallery.generate.sections.styles')" files="StylePresets">
      <!-- @bodyshell-example style-presets -->
      <StylePresets v-model="settings.styles" :options="styles" :disabled="!takes(model, 'styles')" />
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">{{ t('gallery.generate.stylesNote') }}</p>
    </GallerySection>

    <GallerySection :title="t('gallery.generate.sections.queue')" files="GenerationQueue">
      <!-- @bodyshell-example generation-queue -->
      <div class="gallery-row">
        <AppButton @click="queue.submit(image(), 'offline')">{{ t('gallery.generate.buttons.image') }}</AppButton>
        <AppButton @click="queue.submit(video(), 'offline')">{{ t('gallery.generate.buttons.video') }}</AppButton>
        <AppButton @click="queue.submit(speech(), 'offline')">{{ t('gallery.generate.buttons.speech') }}</AppButton>
        <AppButton @click="queue.submit(failing(), 'offline')">{{ t('gallery.generate.buttons.fails') }}</AppButton>
        <AppButton @click="queue.submit(blockedImage(), 'offline')">{{
          t('gallery.generate.buttons.blocked')
        }}</AppButton>
        <AppButton @click="queue.create(image(), 'offline')">{{ t('gallery.generate.buttons.draft') }}</AppButton>
      </div>
      <GenerationQueue :queue="queue" />
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">{{ t('gallery.generate.reload') }}</p>
    </GallerySection>
  </div>
</template>

<style scoped>
.sample {
  height: 56px;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius-sm);
  cursor: grab;
}
</style>
