<script setup lang="ts">
// The gallery's media sections: the transport bar over a short melody made in the page (no media file
// needed), the same bar before any media has loaded, and the keyboard shortcuts with their sheet and
// their commands in the palette.
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/ui/AppButton.vue'
import CommandPalette, { type CommandGroup } from '@/components/ui/CommandPalette.vue'
import MediaShortcuts from '@/components/ui/MediaShortcuts.vue'
import TransportBar from '@/components/ui/TransportBar.vue'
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

const { t } = useI18n()
const melody = melodyUrl()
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
