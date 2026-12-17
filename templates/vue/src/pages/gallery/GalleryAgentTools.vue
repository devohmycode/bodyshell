<script setup lang="ts">
// The gallery's family for AI products, second part: what an agent does
// with its tools, the code it writes and the sources it leans on. Each
// part replays on a script.
import { Globe, Search } from '@lucide/vue'
import { computed, onBeforeUnmount, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/ui/AppButton.vue'
import CitationMarker from '@/components/ui/CitationMarker.vue'
import CodeBlock from '@/components/ui/CodeBlock.vue'
import AnswerContext from '@/components/ui/AnswerContext.vue'
import ContextMeter, { type ContextSegment } from '@/components/ui/ContextMeter.vue'
import EditApproval, {
  type EditRequest,
  type EditChoice,
  type EditFile,
  type EditResult,
} from '@/components/ui/EditApproval.vue'
import FileDiff, { type DiffLine } from '@/components/ui/FileDiff.vue'
import SourceList, { type CitationSource } from '@/components/ui/SourceList.vue'
import ToolApproval, { type ApprovalStatus } from '@/components/ui/ToolApproval.vue'
import ToolCall, { type ToolCallStatus } from '@/components/ui/ToolCall.vue'
import GallerySection from './GallerySection.vue'

const { t, n } = useI18n()

// Every replay of this page runs on timers; they stop with the page.
const timers = new Set<number>()
function later(run: () => void, delay: number) {
  const id = window.setTimeout(() => {
    timers.delete(id)
    run()
  }, delay)
  timers.add(id)
}
onBeforeUnmount(() => timers.forEach((id) => window.clearTimeout(id)))

const CONTEXT = [
  { id: 'instructions', tokens: 6_200 },
  { id: 'files', tokens: 41_000 },
  { id: 'conversation', tokens: 28_500 },
  { id: 'tools', tokens: 12_300 },
] as const

/** Seconds as the language writes them: 1.4 s in English, 1,4 s in French. */
const seconds = (value: number) => t('gallery.agents.seconds', { value: n(value) })

/* Tools and approval */

const pretty = (value: unknown) => JSON.stringify(value, null, 2)
// Kept out of the template: vue-tsc loses track of the types that follow an
// address ("//") written in a template expression.
const PAGE = pretty({ url: 'https://exemple.org/contraste' })
const pages = computed(() =>
  [
    t('gallery.agents.tools.found'),
    `1. ${t('gallery.agents.tools.pages.criterion')}`,
    `2. ${t('gallery.agents.tools.pages.ratio')}`,
  ].join('\n'),
)
const query = computed(() => pretty({ query: t('gallery.agents.tools.query') }))
const COMMAND = 'npm run typecheck\n~/projects/atlas'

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

/* Edit review */

const themeEdit: EditFile = {
  file: 'src/theme/spacing.ts',
  lines: [
    { type: 'removed', oldLine: 1, content: 'export const radius = 4' },
    { type: 'added', newLine: 1, content: 'export const radius = 8' },
    { type: 'removed', oldLine: 2, content: 'export const gap = 6' },
    { type: 'added', newLine: 2, content: 'export const gap = 10' },
  ],
}
const settingsEdit: EditFile = {
  file: 'src/settings.ts',
  lines: [
    { type: 'removed', oldLine: 1, content: 'export const compact = true' },
    { type: 'added', newLine: 1, content: 'export const compact = false' },
  ],
}

function editRequest(id: number, wide: boolean): EditRequest {
  return {
    conversationId: 'appearance',
    branchId: 'main',
    runId: 'spacing',
    callId: 'edit-' + id,
    tool: 'edit_files',
    scope: wide ? 'src/' : 'src/theme/',
    proposed: wide ? [themeEdit, settingsEdit] : [themeEdit],
  }
}

const sample = ref({ id: 1, wide: false, expired: false })
const request = computed(() => editRequest(sample.value.id, sample.value.wide))
const result = ref<EditResult>()

function renew(wide: boolean, expired = false) {
  sample.value = { id: sample.value.id + 1, wide, expired }
  result.value = undefined
}
function answer(reviewed: EditRequest, choice: EditChoice) {
  if (reviewed !== request.value || choice !== 'approved') return
  result.value = { request: reviewed, applied: [{ ...themeEdit, lines: themeEdit.lines.slice(0, 2) }] }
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
  {
    type: 'context',
    oldLine: 17,
    newLine: 17,
    content: "  { id: 'nord', appearance: 'dark', background: '#2e3440' },",
  },
  { type: 'removed', oldLine: 18, content: "  { id: 'dusk', appearance: 'dark', background: '#20222e' }," },
  {
    type: 'added',
    newLine: 18,
    content: "  { id: 'dusk', appearance: 'dark', background: '#1b1d2a', accent: '#e8a35c' },",
  },
  {
    type: 'added',
    newLine: 19,
    content: "  { id: 'dawn', appearance: 'light', background: '#fbf7f1', accent: '#b4541f' },",
  },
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

const answerFiles = [
  { id: 'theme', name: 'theme.md', tokens: 320 },
  { id: 'layout', name: 'layout.md', tokens: 160 },
]
const includedFiles = ref(answerFiles)
const reported = ref(true)
const citations = computed(() => [
  {
    id: 'radius',
    claim: t('gallery.agents.answerDemo.first'),
    file: 'theme.md',
    line: 7,
    excerpt: t('gallery.agents.answerDemo.firstExcerpt'),
  },
  {
    id: 'sidebar',
    claim: t('gallery.agents.answerDemo.second'),
    file: 'layout.md',
    line: 18,
    excerpt: t('gallery.agents.answerDemo.secondExcerpt'),
  },
])

const sources = computed<CitationSource[]>(() => [
  {
    title: t('gallery.agents.sources.contrast.title'),
    url: 'https://exemple.org/wcag/contraste',
    site: 'exemple.org',
    excerpt: t('gallery.agents.sources.contrast.excerpt'),
  },
  {
    title: t('gallery.agents.sources.palette.title'),
    url: 'https://exemple.org/couleurs/palette',
    site: 'exemple.org',
    excerpt: t('gallery.agents.sources.palette.excerpt'),
  },
  {
    title: t('gallery.agents.sources.motion.title'),
    url: 'https://exemple.org/animations',
    site: 'exemple.org',
  },
])

const tokens = reactive<Record<string, number>>(Object.fromEntries(CONTEXT.map(({ id, tokens }) => [id, tokens])))
const segments = computed<ContextSegment[]>(() =>
  CONTEXT.map(({ id }) => ({
    label: t(`gallery.agents.context.${id}`),
    tokens: tokens[id] ?? 0,
  })),
)
const compacting = ref(false)

// Compacting takes a moment, then the conversation's share shrinks.
function compact() {
  compacting.value = true
  later(() => {
    tokens.conversation = 6_000
    compacting.value = false
  }, 1400)
}

function resetContext() {
  for (const { id, tokens: start } of CONTEXT) tokens[id] = start
}
</script>

<template>
  <div class="stack">
    <GallerySection :title="t('gallery.agents.sections.tools')" files="ToolCall · ToolApproval" layout="grid">
      <div data-agent-calls class="gallery-column">
        <div class="gallery-head">
          <p class="gallery-note">{{ t('gallery.agents.tools.calls') }}</p>
          <AppButton variant="ghost" size="sm" :disabled="fetchStatus === 'error'" @click="fetchStatus = 'error'">
            {{ t('gallery.agents.tools.bringBack') }}
          </AppButton>
        </div>
        <!-- @bodyshell-example tool-call -->
        <ToolCall
          name="search_web"
          :summary="t('gallery.agents.tools.search', { query: t('gallery.agents.tools.query') })"
          status="success"
          :duration="seconds(1.5)"
          :input="query"
          :output="pages"
        >
          <template #icon>
            <Search :size="14" aria-hidden="true" />
          </template>
        </ToolCall>
        <ToolCall
          v-model:open="fetchOpen"
          name="fetch_page"
          :summary="t('gallery.agents.tools.reading')"
          :status="fetchStatus"
          :duration="fetchStatus === 'running' ? undefined : seconds(fetchStatus === 'error' ? 8 : 1.4)"
          :input="PAGE"
          :error="fetchStatus === 'error' ? t('gallery.agents.tools.timeout') : undefined"
          retryable
          @retry="retryFetch"
        >
          <template #icon>
            <Globe :size="14" aria-hidden="true" />
          </template>
        </ToolCall>
        <!-- @bodyshell-example-end -->
      </div>
      <div
        class="gallery-column"
        :data-agent-request="approval"
        tabindex="-1"
        role="group"
        :aria-label="t('gallery.agents.tools.permission')"
      >
        <div class="gallery-head">
          <p class="gallery-note">{{ t('gallery.agents.tools.permission') }}</p>
          <AppButton variant="ghost" size="sm" :disabled="approval === 'pending'" @click="approval = 'pending'">
            {{ t('gallery.agents.tools.askAgain') }}
          </AppButton>
        </div>
        <!-- @bodyshell-example tool-approval -->
        <ToolApproval
          tool="run_command"
          :title="t('gallery.agents.tools.approvalTitle')"
          :description="t('gallery.agents.tools.approvalDescription')"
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

    <GallerySection :title="t('gallery.agents.edit.title')" files="EditApproval">
      <p class="gallery-note">{{ t('gallery.agents.edit.intro') }}</p>
      <div class="gallery-row">
        <AppButton size="sm" @click="renew(!sample.wide)">{{
          sample.wide ? t('gallery.agents.edit.narrow') : t('gallery.agents.edit.widen')
        }}</AppButton>
        <AppButton size="sm" @click="renew(sample.wide, true)">{{ t('gallery.agents.edit.expired') }}</AppButton>
        <AppButton size="sm" variant="ghost" @click="renew(sample.wide)">{{
          t('gallery.agents.edit.renew')
        }}</AppButton>
      </div>
      <!-- @bodyshell-example edit-approval -->
      <EditApproval
        :title="t('gallery.agents.edit.question')"
        :request="request"
        :expired="sample.expired"
        risk="medium"
        :result="result"
        @decision="answer"
      />
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection :title="t('gallery.agents.sections.code')" files="CodeBlock · FileDiff" layout="grid">
      <div class="gallery-column">
        <div class="gallery-head">
          <p class="gallery-note">{{ t('gallery.agents.code.block') }}</p>
          <AppButton variant="ghost" size="sm" :disabled="writing" @click="replayCode">{{
            t('gallery.agents.code.replay')
          }}</AppButton>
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
        <p class="gallery-note">{{ t('gallery.agents.code.change') }}</p>
        <!-- @bodyshell-example file-diff -->
        <FileDiff file="src/theme/themes.ts" :lines="DIFF" />
        <!-- @bodyshell-example-end -->
        <CodeBlock :code="pretty({ name: 'atlas', private: true, port: 1420 })" language="json" />
      </div>
    </GallerySection>

    <GallerySection :title="t('gallery.agents.answerDemo.title')" files="AnswerContext">
      <!-- @bodyshell-example answer-context -->
      <AnswerContext
        :model="t('gallery.agents.answerDemo.model')"
        :limit="4096"
        :measured="reported ? 1138 : null"
        :history-estimate="920"
        :citations="citations"
        :attachments="includedFiles"
        @remove="(id) => (includedFiles = includedFiles.filter((file) => file.id !== id))"
      />
      <!-- @bodyshell-example-end -->
      <div class="gallery-row">
        <AppButton size="sm" variant="outline" @click="reported = !reported">
          {{ reported ? t('gallery.agents.answerDemo.hide') : t('gallery.agents.answerDemo.show') }}
        </AppButton>
        <AppButton
          size="sm"
          variant="ghost"
          :disabled="includedFiles.length === answerFiles.length"
          @click="includedFiles = answerFiles"
        >
          {{ t('gallery.agents.answerDemo.restore') }}
        </AppButton>
      </div>
    </GallerySection>

    <GallerySection
      :title="t('gallery.agents.sections.sources')"
      files="CitationMarker · SourceList · ContextMeter"
      layout="grid"
    >
      <div class="gallery-column">
        <p class="gallery-note">{{ t('gallery.agents.sources.citations') }}</p>
        <!-- @bodyshell-example citation-marker -->
        <i18n-t scope="global" keypath="gallery.agents.sources.prose" tag="p" class="demo-prose">
          <template #first>
            <CitationMarker :index="1" :source="sources[0]" />
          </template>
          <template #second>
            <CitationMarker :index="2" :source="sources[1]" />
          </template>
          <template #third>
            <CitationMarker :index="3" :source="sources[2]" />
          </template>
        </i18n-t>
        <!-- @bodyshell-example-end -->
        <!-- @bodyshell-example source-list -->
        <SourceList :sources="sources" />
        <!-- @bodyshell-example-end -->
      </div>
      <div class="gallery-column">
        <div class="gallery-head">
          <p class="gallery-note">{{ t('gallery.agents.sources.meter') }}</p>
          <AppButton variant="ghost" size="sm" @click="resetContext">{{ t('gallery.agents.sources.reset') }}</AppButton>
        </div>
        <div class="gallery-row">
          <!-- @bodyshell-example context-meter -->
          <ContextMeter :segments="segments" :limit="200_000" compactable :compacting="compacting" @compact="compact" />
          <ContextMeter :segments="segments" :limit="100_000" />
          <ContextMeter :segments="segments" :limit="90_000" />
          <!-- @bodyshell-example-end -->
        </div>
        <p class="gallery-note">
          {{ t('gallery.agents.sources.limits') }}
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
