<script setup lang="ts">
// The gallery's media sections: the transport bar over a short melody made in the page (no media file
// needed), the same bar before any media has loaded, the keyboard shortcuts with their sheet and their
// commands in the palette, and the timeline over the same melody, then with a hundred clips.
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/ui/AppButton.vue'
import CommandPalette, { type CommandGroup } from '@/components/ui/CommandPalette.vue'
import MediaShortcuts from '@/components/ui/MediaShortcuts.vue'
import MediaTimeline, { type TimelineDrop } from '@/components/ui/MediaTimeline.vue'
import TransportBar from '@/components/ui/TransportBar.vue'
import {
  applyProposal,
  createTimelineStore,
  insertClips,
  type TimelineProject,
  type TimelineProposal,
} from '@/components/ui/shared/timeline'
import { useElementClock } from '@/components/ui/shared/use-media-clock'
import GallerySection from './GallerySection.vue'

/** Twelve seconds of a C major scale, two notes a second, as a WAV file. */
function melodyUrl(): string {
  const rate = 22_050
  const notes = [262, 294, 330, 349, 392, 440, 494, 523]
  const samples = new Int16Array(rate * 12)
  for (let index = 0; index < samples.length; index++) {
    const time = index / rate
    const note = notes[Math.floor(time * 2) % notes.length] ?? 440
    const within = (time * 2) % 1
    const envelope = Math.min(1, within * 40) * (1 - within)
    samples[index] = Math.round(Math.sin(2 * Math.PI * note * time) * envelope * 0.3 * 32_767)
  }
  const bytes = new ArrayBuffer(44 + samples.length * 2)
  const view = new DataView(bytes)
  const text = (offset: number, value: string) => {
    for (let index = 0; index < value.length; index++) view.setUint8(offset + index, value.charCodeAt(index))
  }
  // The 44-byte header of a WAV file: mono, 16-bit PCM.
  text(0, 'RIFF')
  view.setUint32(4, 36 + samples.length * 2, true)
  text(8, 'WAVE')
  text(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, rate, true)
  view.setUint32(28, rate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  text(36, 'data')
  view.setUint32(40, samples.length * 2, true)
  new Int16Array(bytes, 44).set(samples)
  return URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' }))
}

/** Three tracks over the twelve seconds of the melody. */
function demoProject(): TimelineProject {
  return {
    tracks: [
      { id: 'titles', label: 'Titles', kind: 'text' },
      { id: 'video', label: 'Video', kind: 'video' },
      { id: 'music', label: 'Music', kind: 'audio' },
    ],
    clips: [
      { id: 'title', trackId: 'titles', label: 'Title', startMs: 0, durationMs: 2500 },
      { id: 'credits', trackId: 'titles', label: 'Credits', startMs: 9500, durationMs: 2500 },
      { id: 'wide', trackId: 'video', label: 'Wide shot', startMs: 0, durationMs: 4000, sourceDurationMs: 6000 },
      { id: 'close', trackId: 'video', label: 'Close-up', startMs: 4000, durationMs: 5000, sourceStartMs: 1000, sourceDurationMs: 8000 },
      { id: 'melody', trackId: 'music', label: 'Melody', startMs: 0, durationMs: 12_000, sourceDurationMs: 12_000 },
    ],
  }
}

/** What an agent could propose: a shorter close-up, a logo over it, and no credits. */
const TIGHTEN: TimelineProposal = {
  id: 'tighten',
  label: 'Tighten the cut',
  clips: [
    { id: 'close', trackId: 'video', label: 'Close-up', startMs: 4000, durationMs: 4000, sourceStartMs: 1500, sourceDurationMs: 8000 },
    { id: 'logo', trackId: 'titles', label: 'Logo', startMs: 4000, durationMs: 2000 },
  ],
  removed: ['credits'],
}

/** A hundred clips on four tracks, to try zoom and scrolling under load. */
function crowdedProject(): TimelineProject {
  const kinds = ['video', 'video', 'audio', 'text'] as const
  const tracks = kinds.map((kind, row) => ({ id: `t${row + 1}`, label: `Track ${row + 1}`, kind }))
  const clips = tracks.flatMap((track, row) =>
    Array.from({ length: 25 }, (_, index) => ({
      id: `${track.id}-${index + 1}`,
      trackId: track.id,
      label: `Clip ${row + 1}.${index + 1}`,
      startMs: index * 4000 + row * 500,
      durationMs: 3000 + ((index * 7 + row) % 4) * 250,
    })),
  )
  return { tracks, clips }
}

const { t } = useI18n()
const melody = melodyUrl()
const timeline = createTimelineStore(demoProject())
const crowded = createTimelineStore(crowdedProject())
const proposal = ref<TimelineProposal | null>(null)

function addFiles(files: File[], at: TimelineDrop) {
  const clips = files.map((file, index) => ({ id: file.name, trackId: at.trackId, label: file.name, startMs: at.timeMs + index * 3000, durationMs: 3000 }))
  timeline.apply(insertClips(timeline.getState().project, clips), 'Insert')
}

function accept() {
  if (proposal.value !== null && timeline.apply(applyProposal(timeline.getState().project, proposal.value), proposal.value.label).ok) proposal.value = null
}
const element = ref<HTMLMediaElement | null>(null)
const area = ref<HTMLElement | null>(null)
const sheetRef = ref<InstanceType<typeof MediaShortcuts> | null>(null)
const sheet = ref(false)
const palette = ref(false)
const clock = useElementClock(element)

// The palette lists the shortcuts the sheet holds, and runs the one chosen.
const commands = computed<CommandGroup[]>(() => [{
  label: t('gallery.families.media'),
  items: (sheetRef.value?.shortcuts ?? []).map(({ id, label, keys }) => ({ id, label, shortcut: keys })),
}])

function run(id: string) {
  sheetRef.value?.shortcuts.find((entry) => entry.id === id)?.run()
}
</script>

<template>
  <div class="stack">
    <GallerySection title="Transport bar" files="TransportBar">
      <!-- @bodyshell-example transport-bar -->
      <!-- The clock follows an <audio> or <video> element: useElementClock makes it. -->
      <audio ref="element" :src="melody" preload="auto" />
      <TransportBar :clock="clock" />
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">While the length is unknown, the time controls stay disabled</p>
      <TransportBar :clock="null" />
    </GallerySection>

    <GallerySection title="Keyboard shortcuts" files="MediaShortcuts">
      <!-- @bodyshell-example media-shortcuts -->
      <div ref="area" class="player" role="group" aria-label="Player" tabindex="0">
        <p class="gallery-note">Click here, then: Space plays, J and L move ten seconds, I and O set a loop, ? lists every key.</p>
        <TransportBar :clock="clock" />
        <div class="gallery-row">
          <AppButton @click="sheet = true">Shortcuts</AppButton>
          <AppButton @click="palette = true">Commands</AppButton>
        </div>
        <MediaShortcuts ref="sheetRef" v-model:open="sheet" :clock="clock" :target="area" />
        <CommandPalette v-model:open="palette" :groups="commands" @select="run" />
      </div>
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection title="Timeline" files="MediaTimeline">
      <!-- @bodyshell-example media-timeline -->
      <!-- Drag, trim at the edges, split with S; Ctrl and the wheel zoom. Files dropped on a track become clips. -->
      <TransportBar :clock="clock" />
      <MediaTimeline :store="timeline" :clock="clock" :proposal="proposal" @drop-files="addFiles" />
      <div class="gallery-row">
        <AppButton :disabled="proposal !== null" @click="proposal = TIGHTEN">Propose an edit</AppButton>
        <AppButton :disabled="proposal === null" @click="accept">Accept</AppButton>
        <AppButton :disabled="proposal === null" @click="proposal = null">Discard</AppButton>
      </div>
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">A hundred clips on four tracks, to zoom and scroll</p>
      <MediaTimeline :store="crowded" />
    </GallerySection>
  </div>
</template>

<style scoped>
.player {
  display: flex;
  flex-direction: column;
  padding: 12px;
  border: 1px dashed hsl(var(--line));
  border-radius: var(--radius);
  gap: 12px;
  outline: none;
}

.player:focus-visible {
  box-shadow: 0 0 0 3px hsl(var(--accent) / 40%);
}
</style>
