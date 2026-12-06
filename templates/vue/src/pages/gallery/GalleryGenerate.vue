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
import { defaultSettings, fitSettings, type GenerationModel, type GenerationSettings, takes } from '@/components/ui/shared/generation'
import { type GenerationRequest, isTerminal } from '@/components/ui/shared/jobs'
import { isSending, type ReferenceMode, type ReferenceRole, type ReferenceSet, withReferences } from '@/components/ui/shared/references'
import { JOBS_KEY } from '@/appearance/defaults'
import GallerySection from './GallerySection.vue'

/** A catalogue of made-up models, all run by the offline adapter. */
const STUDIO_VIDEO: GenerationModel = {
  id: 'studio-video',
  label: 'Studio Video',
  provider: 'Offline',
  adapter: 'offline',
  description: 'Camera moves, up to 1080p',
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

const MODELS: GenerationModel[] = [
  STUDIO_VIDEO,
  {
    id: 'studio-video-fast',
    label: 'Studio Video Fast',
    provider: 'Offline',
    adapter: 'offline',
    description: 'Quick drafts',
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
    provider: 'Offline',
    adapter: 'offline',
    status: 'deprecated',
    modes: ['text-to-video'],
    aspectRatios: ['16:9'],
    durations: [5, 10],
    pricing: { amount: 8, unit: 'credits', per: 'second' },
  },
  { id: 'cinema-video', label: 'Cinema Video', provider: 'Offline', adapter: 'offline', status: 'paid', modes: ['text-to-video'], durations: [8, 15] },
  { id: 'retired-video', label: 'Retired Video', provider: 'Offline', adapter: 'offline', status: 'unavailable', modes: ['text-to-video'] },
  {
    id: 'studio-image',
    label: 'Studio Image',
    provider: 'Offline',
    adapter: 'offline',
    description: 'Styles, up to four at once',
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
    provider: 'Offline',
    adapter: 'offline',
    modes: ['text-to-speech'],
    pricing: { amount: 0.5, unit: 'credits', per: 'output' },
  },
]

const STYLES: StyleOption[] = [
  { id: 'watercolour', label: 'Watercolour' },
  { id: 'film-noir', label: 'Film noir' },
  { id: 'grain', label: 'Film grain' },
  { id: 'pastel', label: 'Pastel' },
  { id: 'neon', label: 'Neon' },
]

/** A drawing to drag into a slot, as a gallery of results would give one. */
function sample(hue: number, wide: boolean): string {
  const [width, height] = wide ? [160, 90] : [120, 120]
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="hsl(${hue} 50% 40%)"/>`
    + `<circle cx="${width * 0.7}" cy="${height * 0.35}" r="${height * 0.12}" fill="hsl(${(hue + 40) % 360} 70% 70%)"/></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

const SAMPLES: ReferenceImage[] = [
  { url: sample(200, true), name: 'harbour.svg', type: 'image/svg+xml' },
  { url: sample(20, false), name: 'lantern.svg', type: 'image/svg+xml' },
  { url: sample(280, false), name: 'portrait.svg', type: 'image/svg+xml' },
]

const IMAGE: GenerationRequest = {
  kind: 'image',
  modelId: 'offline-image',
  prompt: 'A lighthouse at dusk, in watercolour',
  params: { aspect_ratio: '1:1' },
}
const VIDEO: GenerationRequest = {
  kind: 'video',
  modelId: 'offline-video',
  prompt: 'A slow pan over a harbour at dawn',
  params: { aspect_ratio: '16:9' },
}
const SPEECH: GenerationRequest = { kind: 'speech', modelId: 'offline-voice', prompt: 'Welcome to the studio.' }
const failing = { ...VIDEO, params: { ...VIDEO.params, outcome: 'failed' } }
const blockedImage = { ...IMAGE, params: { ...IMAGE.params, outcome: 'blocked' } }

const { t, te } = useI18n()
// In an app, the adapters of fal, Replicate or ElevenLabs run where the keys are; the page reaches
// them with bridgeAdapter.
const queue = createJobQueue({ adapters: [offlineAdapter()], storage: localStorage, key: JOBS_KEY })
onMounted(() => queue.resume())
onBeforeUnmount(() => queue.dispose())
const jobs = shallowRef(queue.getJobs())
onBeforeUnmount(queue.subscribe(() => {
  jobs.value = queue.getJobs()
}))

const settings = ref<GenerationSettings>({ ...defaultSettings(STUDIO_VIDEO), prompt: 'A slow dolly toward a lighthouse at dusk, waves below' })
const model = computed(() => MODELS.find((candidate) => candidate.id === settings.value.modelId))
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
  sent.value = queue.submit(sentRequest, chosen.adapter, chosen.expectedMs === undefined ? {} : { expectedMs: chosen.expectedMs })
}

async function improve(prompt: string): Promise<string> {
  await new Promise((resolve) => setTimeout(resolve, 600))
  return `${prompt.trim()}, golden light, shallow depth of field, 35 mm lens`
}

async function detectFace(image: ReferenceImage): Promise<boolean> {
  await new Promise((resolve) => setTimeout(resolve, 500))
  return /portrait|face|selfie/i.test(image.name)
}

/** An image made for a slot by the offline adapter: its job goes through the queue. */
function generateReference(role: ReferenceRole): Promise<ReferenceImage> {
  return new Promise((resolve, reject) => {
    const frame = role === 'start' || role === 'end'
    const id = queue.submit({ kind: 'image', modelId: 'offline-image', prompt: `${t(`generation.references.roles.${role}`)}: ${settings.value.prompt}`, params: { aspect_ratio: frame ? '16:9' : '1:1' } }, 'offline')
    const leave = queue.subscribe(() => {
      const job = queue.getJobs().find((candidate) => candidate.id === id)
      if (job === undefined || !isTerminal(job.snapshot.state)) return
      leave()
      const output = job.snapshot.outputs?.[0]
      if (job.snapshot.state === 'succeeded' && output !== undefined) resolve({ url: output.url, name: `${role}.svg`, ...(output.mediaType === undefined ? {} : { type: output.mediaType }) })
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
  const chosen = MODELS.find((candidate) => candidate.id === id)
  if (chosen !== undefined) settings.value = fitSettings(settings.value, chosen).settings
}
</script>

<template>
  <div class="stack">
    <GallerySection title="Generation composer" files="GenerationComposer">
      <!-- @bodyshell-example generation-composer -->
      <GenerationComposer
        v-model="settings"
        :models="MODELS"
        :improve="improve"
        :blocked="blocked"
        :balance="{ amount: 150, unit: 'credits' }"
        :busy="isSending(references, referenceMode)"
        @generate="generate"
      />
      <!-- @bodyshell-example-end -->
      <div class="gallery-row">
        <SwitchControl v-model="refuse" label="Moderation refuses the next request" />
        <span aria-hidden="true">Moderation refuses the next request</span>
      </div>
      <p class="gallery-note">A balance of 150 credits: 1080p for 8 seconds costs more. Ctrl+Enter generates.</p>
    </GallerySection>

    <GallerySection title="Reference slots" files="ReferenceSlots">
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
      <p class="gallery-note">Drag one of these into a slot; the portrait is refused in the frames, where faces are not taken</p>
      <div class="gallery-row">
        <img
          v-for="image in SAMPLES"
          :key="image.name"
          :src="image.url"
          :alt="image.name"
          draggable="true"
          class="sample"
          @dragstart="onSampleDrag($event, image)"
        >
      </div>
      <p class="gallery-note">The ready references of the mode go with the composer's next request</p>
    </GallerySection>

    <GallerySection title="Models by capability" files="ModelPicker">
      <!-- @bodyshell-example model-picker -->
      <ModelPicker :model-value="settings.modelId" :models="MODELS" @update:model-value="pickModel" />
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">Every model of the catalogue, whatever the mode; the composer lists those of its mode</p>
    </GallerySection>

    <GallerySection v-if="model" title="Parameter bar" files="GenerationParams">
      <!-- @bodyshell-example generation-params -->
      <GenerationParams :model="model" :settings="settings" @change="settings = { ...settings, ...$event }" />
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">Greyed: what {{ model.label }} does not take</p>
    </GallerySection>

    <GallerySection v-if="model" title="Camera moves" files="CameraPresets">
      <!-- @bodyshell-example camera-presets -->
      <CameraPresets v-model="settings.camera" :disabled="!takes(model, 'camera')" />
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">Camera moves go with Studio Video</p>
    </GallerySection>

    <GallerySection v-if="model" title="Styles" files="StylePresets">
      <!-- @bodyshell-example style-presets -->
      <StylePresets v-model="settings.styles" :options="STYLES" :disabled="!takes(model, 'styles')" />
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">Styles go with Studio Image; Space lifts a chip by its handle, the arrows move it</p>
    </GallerySection>

    <GallerySection title="Generation queue" files="GenerationQueue">
      <!-- @bodyshell-example generation-queue -->
      <div class="gallery-row">
        <AppButton @click="queue.submit(IMAGE, 'offline')">Image</AppButton>
        <AppButton @click="queue.submit(VIDEO, 'offline')">Video</AppButton>
        <AppButton @click="queue.submit(SPEECH, 'offline')">Speech</AppButton>
        <AppButton @click="queue.submit(failing, 'offline')">One that fails</AppButton>
        <AppButton @click="queue.submit(blockedImage, 'offline')">One that is blocked</AppButton>
        <AppButton @click="queue.create(IMAGE, 'offline')">A draft</AppButton>
      </div>
      <GenerationQueue :queue="queue" />
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">Reload the page while a job runs: it picks up where it was</p>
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
