<script setup lang="ts">
import { Search } from '@lucide/vue'
import { ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppCalendar from '@/components/ui/AppCalendar.vue'
import ComboBox from '@/components/ui/ComboBox.vue'
import DatePicker from '@/components/ui/DatePicker.vue'
import DropZone from '@/components/ui/DropZone.vue'
import MiniCalendar from '@/components/ui/MiniCalendar.vue'
import NumberField from '@/components/ui/NumberField.vue'
import PinInput from '@/components/ui/PinInput.vue'
import TagsInput from '@/components/ui/TagsInput.vue'
import TextArea from '@/components/ui/TextArea.vue'
import TextField from '@/components/ui/TextField.vue'
import UploadList from '@/components/ui/UploadList.vue'
import { type DateRange, type IsoDate, presetRange, today } from '@/components/ui/shared/dates'
import type { SendFile, UploadRules } from '@/components/ui/shared/uploads'
import { useUploads } from '@/components/ui/shared/use-uploads'
import { useToasts } from '@/composables/useToasts'
import GallerySection from './GallerySection.vue'

const { notify } = useToasts()

const name = ref('Untitled project')
const query = ref('')
const email = ref('')
const projectId = ref('prj-2041')
const notes = ref('A text area grows with its text, up to six lines here, then scrolls.')
const archivedNotes = ref('Moved to the 2026 archive.')
const copies = ref(2)
const zoom = ref(1)
const code = ref('')
const tags = ref(['design', 'vue'])
const language = ref<string | undefined>('en')

const languages = [
  { value: 'de', label: 'German' },
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Spanish' },
  { value: 'fr', label: 'French' },
  { value: 'it', label: 'Italian' },
  { value: 'ja', label: 'Japanese' },
  { value: 'nl', label: 'Dutch' },
  { value: 'pt', label: 'Portuguese' },
]

// What the example takes: pictures and PDF files, 2 MB each at most, six files in all.
const uploadAccept = ['image/*', '.pdf']
const uploadRules: UploadRules = { accept: uploadAccept, maxSize: 2 * 1024 * 1024, maxFiles: 6 }

// Stands for the application's own upload: it goes on step by step, and a file named with "fail" fails halfway.
const pretendSend: SendFile<File> = (file, { onProgress, signal }) =>
  new Promise((resolve, reject) => {
    let sent = 0
    const timer = setInterval(() => {
      sent += 0.1
      if (file.name.includes('fail') && sent > 0.5) {
        clearInterval(timer)
        reject(new Error('The server refused the file'))
      }
      else if (sent >= 1) {
        clearInterval(timer)
        resolve()
      }
      else {
        onProgress(sent)
      }
    }, 200)
    signal.addEventListener('abort', () => {
      clearInterval(timer)
      reject(new DOMException('Stopped', 'AbortError'))
    })
  })

// Files made here, so that the example needs none of yours: two go through, one fails, the rules refuse two.
const sampleFiles = (): File[] => [
  new File([new Uint8Array(380_000)], 'portrait.png', { type: 'image/png' }),
  new File([new Uint8Array(1_200_000)], 'contract.pdf', { type: 'application/pdf' }),
  new File([new Uint8Array(640_000)], 'scan-fail.pdf', { type: 'application/pdf' }),
  new File([new Uint8Array(3_400_000)], 'poster.png', { type: 'image/png' }),
  new File(['A few words.'], 'notes.txt', { type: 'text/plain' }),
]

const uploads = useUploads(pretendSend, { rules: uploadRules, concurrent: 2 })
const uploadItems = uploads.items

// Days are written "2026-12-04"; the last seven days end today, whatever the first day of the week.
const day = ref<IsoDate | null>(today())
const period = ref<DateRange | null>(null)
const due = ref<IsoDate | null>(null)
const stay = ref<DateRange | null>(presetRange('last7Days', today(), 1))
</script>

<template>
  <div class="stack">
    <GallerySection title="Text fields" files="TextField · TextArea" layout="grid">
      <!-- @bodyshell-example text-field -->
      <TextField v-model="name" label="Name" hint="Shown in the title bar." />
      <TextField v-model="query" label="Search" type="search" placeholder="Search…">
        <template #leading>
          <Search :size="15" />
        </template>
      </TextField>
      <TextField
        v-model="email"
        label="Email address"
        type="email"
        placeholder="name@example.com"
        hint="Receipts are sent there."
        :error="email === '' || email.includes('.') ? undefined : 'Incomplete address.'"
      />
      <TextField v-model="projectId" label="Project ID" disabled />
      <!-- @bodyshell-example-end -->
      <!-- @bodyshell-example text-area -->
      <TextArea
        v-model="notes"
        label="Notes"
        :rows="2"
        :max-rows="6"
        :maxlength="400"
        hint="Shown to everyone on the project."
        :error="notes.length > 300 ? 'Keep the notes under 300 characters.' : undefined"
      />
      <TextArea v-model="archivedNotes" label="Archived notes" :rows="2" disabled />
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection title="Numbers" files="NumberField" layout="grid">
      <!-- @bodyshell-example number-field -->
      <NumberField v-model="copies" label="Copies" :min="1" :max="99" />
      <NumberField
        v-model="zoom"
        label="Zoom"
        :min="0.25"
        :max="4"
        :step="0.25"
        :format-options="{ style: 'percent' }"
        hint="The up and down arrows change the value."
      />
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection title="Searching a list" files="ComboBox" layout="grid">
      <!-- @bodyshell-example combo-box -->
      <ComboBox v-model="language" :options="languages" label="Language" placeholder="Choose a language…" />
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection title="Tags" files="TagsInput">
      <!-- @bodyshell-example tags-input -->
      <TagsInput
        v-model="tags"
        label="Keywords"
        placeholder="Add…"
        hint="Enter or a comma adds the word; Backspace removes the last one."
      />
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection title="One-time code" files="PinInput">
      <div class="gallery-row">
        <!-- @bodyshell-example pin-input -->
        <PinInput v-model="code" label="Verification code" @complete="notify(`Code entered: ${$event}`, 'success')" />
        <!-- @bodyshell-example-end -->
        <p class="gallery-note">{{ code.length }} of 6 digits. A pasted code fills every box.</p>
      </div>
    </GallerySection>

    <GallerySection title="Uploads" files="DropZone · UploadList">
      <!-- @bodyshell-example drop-zone -->
      <!-- Every file goes to the queue of uploads, which applies the rules and sends with the application's function. -->
      <DropZone :accept="uploadAccept" hint="Pictures or PDF, up to 2 MB each" @files="uploads.add" />
      <!-- @bodyshell-example-end -->
      <div class="gallery-row">
        <AppButton @click="uploads.add(sampleFiles())">Add sample files</AppButton>
        <AppButton variant="ghost" @click="uploads.clear()">Clear the list</AppButton>
      </div>
      <!-- @bodyshell-example upload-list -->
      <UploadList :items="uploadItems" @cancel="uploads.cancel" @retry="uploads.retry" @remove="uploads.remove" />
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection title="Dates" files="AppCalendar · DatePicker · MiniCalendar">
      <div class="gallery-row fields__calendars">
        <!-- @bodyshell-example calendar -->
        <!-- A day is written "2026-12-04"; with mode="range", two picks make a range. -->
        <AppCalendar v-model="day" />
        <AppCalendar v-model:range="period" mode="range" />
        <!-- @bodyshell-example-end -->
      </div>
      <div class="gallery-row">
        <!-- @bodyshell-example date-picker -->
        <!-- A usual range is offered by its name; the picker names it and counts its days. -->
        <DatePicker v-model="due" clearable />
        <DatePicker
          v-model:range="stay"
          mode="range"
          :presets="['today', 'last7Days', 'last30Days', 'thisMonth', 'lastMonth']"
          clearable
        />
        <!-- @bodyshell-example-end -->
      </div>
      <!-- @bodyshell-example mini-calendar -->
      <MiniCalendar v-model="day" />
      <!-- @bodyshell-example-end -->
    </GallerySection>
  </div>
</template>

<style scoped>
.fields__calendars {
  align-items: flex-start;
  gap: 24px;
}
</style>
