<script setup lang="ts">
// The gallery's family for AI products, second part: what an agent does
// with its tools, the code it writes and the sources it leans on. Each
// part replays on a script.
import { Globe, Search } from '@lucide/vue'
import { computed, onBeforeUnmount, reactive, ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import CitationMarker from '@/components/ui/CitationMarker.vue'
import CodeBlock from '@/components/ui/CodeBlock.vue'
import ContextMeter, { type ContextSegment } from '@/components/ui/ContextMeter.vue'
import FileDiff, { type DiffLine } from '@/components/ui/FileDiff.vue'
import SourceList, { type CitationSource } from '@/components/ui/SourceList.vue'
import ToolApproval, { type ApprovalStatus } from '@/components/ui/ToolApproval.vue'
import ToolCall, { type ToolCallStatus } from '@/components/ui/ToolCall.vue'
import GallerySection from './GallerySection.vue'

// Every replay of this page runs on timers; they stop with the page.
const timers = new Set<number>()
function later(run: () => void, delay: number) {
  const id = window.setTimeout(() => {
    timers.delete(id)
    run()
  }, delay)
  timers.add(id)
}
onBeforeUnmount(() => timers.forEach(id => window.clearTimeout(id)))

const CONTEXT: ContextSegment[] = [
  { label: 'Instructions', tokens: 6_200 },
  { label: 'Attached files', tokens: 41_000 },
  { label: 'Conversation', tokens: 28_500 },
  { label: 'Tool results', tokens: 12_300 },
]

/* Tools and approval */

const pretty = (value: unknown) => JSON.stringify(value, null, 2)
// Kept out of the template: vue-tsc loses track of the types that follow an
// address ("//") written in a template expression.
const PAGE = pretty({ url: 'https://exemple.org/contraste' })
const PAGES = '3 pages found\n1. Understanding success criterion 1.4.3\n2. Computing a contrast ratio'
const COMMAND = 'npm run typecheck\n~/projects/bodyshell'

const fetchStatus = ref<ToolCallStatus>('error')
const fetchOpen = ref(true)
const approval = ref<ApprovalStatus>('pending')

// A retry runs for a moment, then succeeds.
function retryFetch() {
  fetchStatus.value = 'running'
  later(() => {
    fetchStatus.value = 'success'
  }, 1500)
}

/* Code and changes */

const SAMPLE = `import { derivePalette, type Palette } from './palette'

// Two colours are enough: the background and the accent.
export const dusk = derivePalette('dark', '#1b1d2a', '#e8a35c')
export const dawn = derivePalette('light', '#fbf7f1', '#b4541f')

export function register(themes: Map<string, Palette>): number {
  themes.set('dusk', dusk)
  themes.set('dawn', dawn)
  return themes.size
}`

const DIFF: DiffLine[] = [
  { type: 'context', oldLine: 16, newLine: 16, content: 'const SPECS: ThemeSpec[] = [' },
  { type: 'context', oldLine: 17, newLine: 17, content: '  { id: \'nord\', appearance: \'dark\', background: \'#2e3440\' },' },
  { type: 'removed', oldLine: 18, content: '  { id: \'dusk\', appearance: \'dark\', background: \'#20222e\' },' },
  { type: 'added', newLine: 18, content: '  { id: \'dusk\', appearance: \'dark\', background: \'#1b1d2a\', accent: \'#e8a35c\' },' },
  { type: 'added', newLine: 19, content: '  { id: \'dawn\', appearance: \'light\', background: \'#fbf7f1\', accent: \'#b4541f\' },' },
  { type: 'context', oldLine: 19, newLine: 20, content: ']' },
]

const written = ref(SAMPLE.length)
const writing = computed(() => written.value < SAMPLE.length)

// The code replays as a model would write it, a few letters at a time.
function replayCode() {
  written.value = 0
  const next = () => {
    written.value = Math.min(written.value + 9, SAMPLE.length)
    if (written.value < SAMPLE.length) later(next, 40)
  }
  later(next, 40)
}

/* Sources and context */

const SOURCES: CitationSource[] = [
  {
    title: 'Understanding the minimum contrast criterion',
    url: 'https://exemple.org/wcag/contraste',
    site: 'exemple.org',
    excerpt: 'Body text needs a contrast ratio of at least 4.5 to 1 against its background.',
  },
  {
    title: 'Colours derived from two values',
    url: 'https://exemple.org/couleurs/palette',
    site: 'exemple.org',
    excerpt: 'The background and the accent are enough: surfaces, lines and text follow from them.',
  },
  {
    title: 'Reducing motion when the system asks',
    url: 'https://exemple.org/animations',
    site: 'exemple.org',
  },
]

const segments = reactive(CONTEXT.map(segment => ({ ...segment })))
const compacting = ref(false)

// Compacting takes a moment, then the conversation's share shrinks.
function compact() {
  compacting.value = true
  later(() => {
    const conversation = segments.find(segment => segment.label === 'Conversation')
    if (conversation) conversation.tokens = 6_000
    compacting.value = false
  }, 1400)
}

function resetContext() {
  CONTEXT.forEach((segment, index) => {
    const target = segments[index]
    if (target) target.tokens = segment.tokens
  })
}
</script>

<template>
  <div class="stack">
    <GallerySection title="Tools and permissions" files="ToolCall · ToolApproval" layout="grid">
      <div class="gallery-column">
        <div class="gallery-head">
          <p class="gallery-note">Tool calls</p>
          <AppButton variant="ghost" size="sm" :disabled="fetchStatus === 'error'" @click="fetchStatus = 'error'">
            Bring back the failure
          </AppButton>
        </div>
        <!-- @bodyshell-example tool-call -->
        <ToolCall
          name="search_web"
          summary="Search for “WCAG text contrast”"
          status="success"
          duration="1.5 s"
          :input="pretty({ query: 'WCAG text contrast' })"
          :output="PAGES"
        >
          <template #icon>
            <Search :size="14" aria-hidden="true" />
          </template>
        </ToolCall>
        <ToolCall
          v-model:open="fetchOpen"
          name="fetch_page"
          summary="Reading example.org/contrast"
          :status="fetchStatus"
          :duration="fetchStatus === 'running' ? undefined : fetchStatus === 'error' ? '8 s' : '1.4 s'"
          :input="PAGE"
          :error="fetchStatus === 'error' ? 'The page did not answer after 8 seconds.' : undefined"
          retryable
          @retry="retryFetch"
        >
          <template #icon>
            <Globe :size="14" aria-hidden="true" />
          </template>
        </ToolCall>
        <!-- @bodyshell-example-end -->
      </div>
      <div class="gallery-column">
        <div class="gallery-head">
          <p class="gallery-note">Permission request</p>
          <AppButton variant="ghost" size="sm" :disabled="approval === 'pending'" @click="approval = 'pending'">
            Ask again
          </AppButton>
        </div>
        <!-- @bodyshell-example tool-approval -->
        <ToolApproval
          tool="run_command"
          title="Run the type check"
          description="The agent wants to run a command in the project folder."
          :parameters="COMMAND"
          risk="low"
          :status="approval"
          allow-always
          @approve="approval = 'approved'"
          @always="approval = 'approved'"
          @deny="approval = 'denied'"
        />
        <!-- @bodyshell-example-end -->
      </div>
    </GallerySection>

    <GallerySection title="Code and changes" files="CodeBlock · FileDiff" layout="grid">
      <div class="gallery-column">
        <div class="gallery-head">
          <p class="gallery-note">Code block</p>
          <AppButton variant="ghost" size="sm" :disabled="writing" @click="replayCode">Replay the typing</AppButton>
        </div>
        <!-- @bodyshell-example code-block -->
        <CodeBlock
          :code="SAMPLE.slice(0, written)"
          language="ts"
          filename="src/theme/custom.ts"
          line-numbers
          :highlight-lines="[4, 5]"
          :status="writing ? 'streaming' : 'complete'"
        />
        <!-- @bodyshell-example-end -->
      </div>
      <div class="gallery-column">
        <p class="gallery-note">A file change</p>
        <!-- @bodyshell-example file-diff -->
        <FileDiff file="src/theme/themes.ts" :lines="DIFF" />
        <!-- @bodyshell-example-end -->
        <CodeBlock :code="pretty({ name: 'bodyshell-vue', private: true, port: 1420 })" language="json" />
      </div>
    </GallerySection>

    <GallerySection title="Sources and context" files="CitationMarker · SourceList · ContextMeter" layout="grid">
      <div class="gallery-column">
        <p class="gallery-note">Citations</p>
        <!-- @bodyshell-example citation-marker -->
        <p class="demo-prose">
          Body text needs a contrast of at least 4.5 to 1<CitationMarker :index="1" :source="SOURCES[0]" />.
          Two colours are enough to derive a whole palette<CitationMarker :index="2" :source="SOURCES[1]" />,
          and animations fade out when the system asks for it<CitationMarker :index="3" :source="SOURCES[2]" />.
        </p>
        <!-- @bodyshell-example-end -->
        <!-- @bodyshell-example source-list -->
        <SourceList :sources="SOURCES" />
        <!-- @bodyshell-example-end -->
      </div>
      <div class="gallery-column">
        <div class="gallery-head">
          <p class="gallery-note">Context meter</p>
          <AppButton variant="ghost" size="sm" @click="resetContext">Reset</AppButton>
        </div>
        <div class="gallery-row">
          <!-- @bodyshell-example context-meter -->
          <ContextMeter :segments="segments" :limit="200_000" compactable :compacting="compacting" @compact="compact" />
          <ContextMeter :segments="segments" :limit="100_000" />
          <ContextMeter :segments="segments" :limit="90_000" />
          <!-- @bodyshell-example-end -->
        </div>
        <p class="gallery-note">
          The same conversation against three limits: the meter warns at 80%, then alerts at 95%. A press opens the details.
        </p>
      </div>
    </GallerySection>
  </div>
</template>

<style scoped>
.demo-prose {
  margin: 0;
  font-size: 0.9rem;
  line-height: 1.7;
}
</style>
