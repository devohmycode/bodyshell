<script setup lang="ts">
// More of the gallery's family for AI products: what goes with a message
// (model, files, queue), what a reply carries (reasoning, versions,
// checkpoints), what a run leaves (terminal, files, failures, tests) and
// the questions an agent asks. Everything runs on a script.
import { Paperclip, RotateCw } from '@lucide/vue'
import { computed, onBeforeUnmount, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/ui/AppButton.vue'
import AttachmentList, { type AttachmentItem } from '@/components/ui/AttachmentList.vue'
import ChatMessage from '@/components/ui/ChatMessage.vue'
import CheckpointMark from '@/components/ui/CheckpointMark.vue'
import FileTree, { type FileTreeNode } from '@/components/ui/FileTree.vue'
import MessageBranches from '@/components/ui/MessageBranches.vue'
import MessageQueue, { type QueuedMessage } from '@/components/ui/MessageQueue.vue'
import ModelSelector, { type EffortOption, type ModelOption } from '@/components/ui/ModelSelector.vue'
import QuestionCard, { type QuestionOption } from '@/components/ui/QuestionCard.vue'
import ReasoningBlock from '@/components/ui/ReasoningBlock.vue'
import ReplySession from '@/components/ui/ReplySession.vue'
import StackTrace, { type StackFrame } from '@/components/ui/StackTrace.vue'
import TerminalBlock from '@/components/ui/TerminalBlock.vue'
import TestResults, { type TestSuite } from '@/components/ui/TestResults.vue'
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

/* Around the input */

// The model names are the providers'; the descriptions are messages.
const MODELS = [
  { id: 'claude-opus', label: 'Claude Opus', provider: 'anthropic', description: 'opus', tag: '200 k' },
  { id: 'claude-sonnet', label: 'Claude Sonnet', provider: 'anthropic', description: 'sonnet', tag: '200 k' },
  { id: 'claude-haiku', label: 'Claude Haiku', provider: 'anthropic', description: 'haiku', tag: '200 k' },
  { id: 'gpt', label: 'GPT', provider: 'openai', description: 'gpt', tag: '400 k' },
  { id: 'codex', label: 'Codex', provider: 'codex', description: 'codex', tag: '400 k' },
  { id: 'gemini-pro', label: 'Gemini Pro', provider: 'gemini', description: 'geminiPro', tag: '1 M' },
  { id: 'gemini-flash', label: 'Gemini Flash', provider: 'gemini', description: 'geminiFlash', tag: '1 M' },
  { id: 'mistral-large', label: 'Mistral Large', provider: 'mistral', description: 'mistral', tag: '128 k' },
  { id: 'grok', label: 'Grok', provider: 'grok', description: 'grok', tag: '256 k' },
] as const
const models = computed<ModelOption[]>(() => [
  ...MODELS.map((model) => ({ ...model, description: t(`gallery.agents.models.${model.description}`) })),
  {
    id: 'local',
    label: t('gallery.agents.models.local'),
    provider: 'ollama',
    description: t('gallery.agents.models.localDescription'),
    tag: '32 k',
  },
])

const efforts = computed<EffortOption[]>(() => [
  { id: 'low', label: t('gallery.agents.efforts.low') },
  { id: 'medium', label: t('gallery.agents.efforts.medium') },
  { id: 'high', label: t('gallery.agents.efforts.high') },
])

/** Sizes as the language writes them: 1.2 MB in English, 1,2 Mo in French. */
const kilobytes = (value: number) => t('gallery.agents.sizes.kilobytes', { value: n(value) })
const megabytes = (value: number) => t('gallery.agents.sizes.megabytes', { value: n(value) })
const gigabytes = (value: number) => t('gallery.agents.sizes.gigabytes', { value: n(value) })

// A picture drawn here, so that the gallery loads nothing from the network.
const picture = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">' +
    '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0" stop-color="#5b6ee1"/><stop offset="1" stop-color="#d9508a"/>' +
    '</linearGradient></defs>' +
    '<rect width="96" height="96" fill="url(#g)"/>' +
    '<circle cx="68" cy="30" r="11" fill="#fff" fill-opacity=".85"/>' +
    '<path d="M0 96 34 52l20 22 14-12 28 34z" fill="#fff" fill-opacity=".55"/>' +
    '</svg>',
)}`

const FILES = computed<AttachmentItem[]>(() => [
  { id: 'shot', name: 'capture.png', type: 'image/png', size: kilobytes(412), url: picture },
  { id: 'spec', name: 'specification.pdf', type: 'application/pdf', size: megabytes(1.2) },
  { id: 'data', name: 'ventes-2026.csv', type: 'text/csv', size: kilobytes(88) },
  { id: 'code', name: 'palette.ts', size: kilobytes(3) },
])

const rows = computed<AttachmentItem[]>(() => [
  { id: 'spec', name: 'specification.pdf', type: 'application/pdf', size: megabytes(1.2) },
  { id: 'up', name: 'maquette.fig', size: megabytes(4.2), progress: 0.42 },
  {
    id: 'big',
    name: 'archive.zip',
    size: gigabytes(2.1),
    error: t('gallery.agents.attachments.tooLarge', { size: megabytes(25) }),
  },
])

const QUEUE = [{ id: 'q1' }, { id: 'q2', attachments: 2 }, { id: 'q3' }] as const

const model = ref('claude-sonnet')
const effort = ref('medium')
// The files and the queue are kept as ids, so that their texts follow the language.
const fileIds = ref(FILES.value.map((file) => file.id))
const files = computed(() => FILES.value.filter((file) => fileIds.value.includes(file.id)))
const progress = ref<number>()
const queued = ref<string[]>(QUEUE.map((item) => item.id))
const queue = computed<QueuedMessage[]>(() =>
  QUEUE.filter((item) => queued.value.includes(item.id)).map((item) => ({
    ...item,
    text: t(`gallery.agents.queue.${item.id}`),
  })),
)

const tiles = computed<AttachmentItem[]>(() =>
  progress.value === undefined
    ? files.value
    : [
        ...files.value,
        {
          id: 'new',
          name: 'maquette.fig',
          size: megabytes(4.2),
          progress: progress.value < 1 ? progress.value : undefined,
        },
      ],
)

// A file being sent: its share grows until it is in.
function attach() {
  progress.value = 0
  const next = () => {
    const now = progress.value ?? 1
    if (now >= 1) {
      progress.value = undefined
      return
    }
    progress.value = Math.min(now + 0.14, 1)
    later(next, progress.value >= 1 ? 300 : 260)
  }
  later(next, 260)
}

function drop(id: string) {
  queued.value = queued.value.filter((item) => item !== id)
}

/* Reasoning, versions and checkpoints */

const thoughts = computed(() =>
  [t('gallery.agents.reasoning.thoughts.first'), t('gallery.agents.reasoning.thoughts.second')].join('\n\n'),
)

const VERSIONS = ['entry', 'derive', 'settings'] as const

const thought = ref(Number.MAX_SAFE_INTEGER)
const thinking = computed(() => thought.value < thoughts.value.length)
const version = ref(1)
const session = ref(0)
const savedReply = computed(() => ({
  callId: 'edit-theme',
  result: t('gallery.agents.reasoning.session.result'),
  original: [
    t('gallery.agents.reasoning.session.a'),
    t('gallery.agents.reasoning.session.b'),
    t('gallery.agents.reasoning.session.c'),
  ],
  alternative: [
    t('gallery.agents.reasoning.session.d'),
    t('gallery.agents.reasoning.session.e'),
    t('gallery.agents.reasoning.session.f'),
  ],
}))
const waiting = computed(() => QUEUE.map((item) => ({ ...item, text: t(`gallery.agents.queue.${item.id}`) })))

function replayThoughts() {
  thought.value = 0
  const next = () => {
    thought.value = Math.min(thought.value + 6, thoughts.value.length)
    if (thought.value < thoughts.value.length) later(next, 40)
  }
  later(next, 40)
}

/* Runs */

const ESC = '\u001B'
const OUTPUT = [
  `${ESC}[2m> atlas@0.1.0 test${ESC}[0m`,
  `${ESC}[2m> vitest run${ESC}[0m`,
  '',
  ` ${ESC}[32m✓${ESC}[0m src/theme/palette.test.ts ${ESC}[2m(6 tests)${ESC}[0m 18ms`,
  ` ${ESC}[32m✓${ESC}[0m src/theme/color.test.ts ${ESC}[2m(9 tests)${ESC}[0m 11ms`,
  ` ${ESC}[31m✗${ESC}[0m src/stores/app.test.ts ${ESC}[2m(4 tests | 1 failed)${ESC}[0m 42ms`,
  `   ${ESC}[31m→ keeps the chosen theme after a reload${ESC}[0m`,
  '',
  ` ${ESC}[1mTest Files${ESC}[0m  ${ESC}[31m1 failed${ESC}[0m | ${ESC}[32m2 passed${ESC}[0m (3)`,
  ` ${ESC}[1m     Tests${ESC}[0m  ${ESC}[31m1 failed${ESC}[0m | ${ESC}[32m18 passed${ESC}[0m (19)`,
  ` ${ESC}[1m  Duration${ESC}[0m  ${ESC}[33m1.42s${ESC}[0m`,
]

const TREE: FileTreeNode[] = [
  {
    name: 'src',
    children: [
      {
        name: 'components',
        children: [
          { name: 'UsageBar.vue', added: 164, change: 'added' },
          { name: 'ProviderIcon.vue', added: 58, change: 'added' },
        ],
      },
      {
        name: 'theme',
        children: [
          { name: 'palette.ts', added: 12, removed: 4, change: 'modified' },
          { name: 'legacy.ts', removed: 86, change: 'deleted' },
        ],
      },
      { name: 'main.ts', added: 21, removed: 2, change: 'modified' },
    ],
  },
  { name: 'README.md', added: 9, removed: 1, change: 'modified' },
]

const TRACE = `TypeError: Cannot read properties of undefined (reading 'accent')
    at derivePalette (src/theme/palette.ts:42:18)
    at applyTheme (src/theme/theme.ts:17:21)
    at Proxy.setTheme (src/stores/app.ts:88:5)
    at callWithErrorHandling (node_modules/@vue/runtime-core/dist/runtime-core.esm-bundler.js:199:19)
    at node:internal/process/task_queues:105:5`

// The test names are code, as the test files write them; only the durations follow the language.
const milliseconds = (value: number) => t('gallery.agents.milliseconds', { value: n(value) })
const suites = computed<TestSuite[]>(() => [
  {
    name: 'src/stores/app.test.ts',
    tests: [
      { name: 'loads the saved preferences', status: 'passed', duration: milliseconds(6) },
      {
        name: 'keeps the chosen theme after a reload',
        status: 'failed',
        duration: milliseconds(31),
        error: "AssertionError: expected 'light' to be 'dark'\n  at src/stores/app.test.ts:48:27",
      },
      { name: 'ignores an unknown theme', status: 'passed', duration: milliseconds(3) },
      { name: 'migrates the old format', status: 'skipped' },
    ],
  },
  {
    name: 'src/theme/palette.test.ts',
    tests: [
      { name: 'derives the palette from the background and the accent', status: 'passed', duration: milliseconds(9) },
      { name: 'keeps text readable on the accent', status: 'passed', duration: milliseconds(5) },
    ],
  },
  {
    name: 'src/theme/color.test.ts',
    tests: [
      { name: 'reads a hexadecimal colour', status: 'passed', duration: milliseconds(2) },
      { name: 'rejects a malformed colour', status: 'passed', duration: milliseconds(2) },
    ],
  },
])

const lines = ref(OUTPUT.length)
const running = computed(() => lines.value < OUTPUT.length)
const output = computed(() =>
  OUTPUT.slice(0, lines.value)
    .map((line) => `${line}\n`)
    .join(''),
)
const selected = ref('src/theme/palette.ts')
const opened = ref('')

function rerun() {
  lines.value = 0
  const next = () => {
    lines.value += 1
    if (lines.value < OUTPUT.length) later(next, 260)
  }
  later(next, 260)
}

function openFrame(frame: StackFrame) {
  opened.value = `${frame.file ?? ''}:${frame.line ?? ''}`
}

/* Questions */

const databases = computed<QuestionOption[]>(() => [
  { value: 'sqlite', label: 'SQLite', description: t('gallery.agents.questions.databases.sqlite') },
  { value: 'postgres', label: 'PostgreSQL', description: t('gallery.agents.questions.databases.postgres') },
  {
    value: 'later',
    label: t('gallery.agents.questions.databases.later'),
    description: t('gallery.agents.questions.databases.laterDescription'),
  },
])

const scopes = computed<QuestionOption[]>(() => [
  { value: 'src', label: t('gallery.agents.questions.scopes.src') },
  { value: 'tests', label: t('gallery.agents.questions.scopes.tests') },
  { value: 'docs', label: t('gallery.agents.questions.scopes.docs') },
])

const database = ref<string>()
const scope = ref<string>()

function labelsOf(options: QuestionOption[], values: string[]) {
  return options.filter((option) => values.includes(option.value)).map((option) => option.label)
}

function answerDatabase(values: string[], other: string | undefined) {
  database.value = [...labelsOf(databases.value, values), other].filter(Boolean).join(', ')
}
</script>

<template>
  <div class="stack">
    <GallerySection :title="t('gallery.agents.sections.around')" files="ModelSelector · AttachmentList · MessageQueue">
      <p class="gallery-note">{{ t('gallery.agents.around.picker') }}</p>
      <div>
        <!-- @bodyshell-example model-selector -->
        <ModelSelector v-model="model" v-model:effort="effort" :models="models" :efforts="efforts" />
        <!-- @bodyshell-example-end -->
      </div>
      <p class="gallery-note">{{ t('gallery.agents.around.tiles') }}</p>
      <AttachmentList :items="tiles" removable @remove="fileIds = fileIds.filter((id) => id !== $event)" />
      <div class="gallery-row">
        <AppButton size="sm" :disabled="progress !== undefined" @click="attach">
          <Paperclip :size="13" aria-hidden="true" />
          {{ t('gallery.agents.actions.file') }}
        </AppButton>
        <AppButton variant="ghost" size="sm" @click="fileIds = FILES.map((file) => file.id)">{{
          t('gallery.agents.around.resetFiles')
        }}</AppButton>
      </div>
      <!-- @bodyshell-example attachment-list -->
      <p class="gallery-note">{{ t('gallery.agents.around.inline') }}</p>
      <AttachmentList :items="FILES.slice(0, 3)" variant="inline" />
      <p class="gallery-note">{{ t('gallery.agents.around.list') }}</p>
      <AttachmentList class="demo-narrow" :items="rows" variant="list" removable />
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">{{ t('gallery.agents.around.waiting') }}</p>
      <!-- @bodyshell-example message-queue -->
      <MessageQueue class="demo-narrow" :items="queue" sendable editable @send-now="drop" @edit="drop" @remove="drop" />
      <!-- @bodyshell-example-end -->
      <div v-if="queue.length < QUEUE.length" class="gallery-row">
        <AppButton variant="ghost" size="sm" @click="queued = QUEUE.map((item) => item.id)">
          {{ t('gallery.agents.around.resetQueue') }}
        </AppButton>
      </div>
    </GallerySection>

    <GallerySection
      :title="t('gallery.agents.sections.reasoning')"
      files="ReasoningBlock · MessageBranches · CheckpointMark · ReplySession"
    >
      <p class="gallery-note">{{ t('gallery.agents.reasoning.note') }}</p>
      <!-- @bodyshell-example reasoning-block -->
      <ReasoningBlock :streaming="thinking">{{ thoughts.slice(0, thought) }}</ReasoningBlock>
      <!-- @bodyshell-example-end -->
      <div class="gallery-row">
        <AppButton size="sm" :disabled="thinking" @click="replayThoughts">
          <RotateCw :size="13" aria-hidden="true" />
          {{ t('gallery.agents.thinking.replay') }}
        </AppButton>
      </div>
      <p class="gallery-note">{{ t('gallery.agents.reasoning.versionsNote') }}</p>
      <!-- @bodyshell-example message-branches -->
      <ChatMessage from="assistant">
        {{ t(`gallery.agents.reasoning.versions.${VERSIONS[version] ?? 'entry'}`) }}
        <template #footer>
          <MessageBranches v-model="version" :count="VERSIONS.length" />
        </template>
      </ChatMessage>
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">{{ t('gallery.agents.reasoning.checkpointNote') }}</p>
      <!-- @bodyshell-example checkpoint-mark -->
      <CheckpointMark :detail="t('gallery.agents.reasoning.checkpoint')" />
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">{{ t('gallery.agents.reasoning.session.guide') }}</p>
      <!-- @bodyshell-example reply-session -->
      <ReplySession :key="session" :checkpoint="savedReply" :messages="waiting" />
      <!-- @bodyshell-example-end -->
      <div class="gallery-row">
        <AppButton size="sm" variant="ghost" @click="session++">
          <RotateCw :size="13" aria-hidden="true" />
          {{ t('gallery.agents.reasoning.session.reset') }}
        </AppButton>
      </div>
    </GallerySection>

    <GallerySection
      :title="t('gallery.agents.sections.running')"
      files="TerminalBlock · FileTree · StackTrace · TestResults"
    >
      <p class="gallery-note">{{ t('gallery.agents.running.command') }}</p>
      <!-- @bodyshell-example terminal-block -->
      <TerminalBlock command="npm test" :output="output" :status="running ? 'running' : 'error'" :exit-code="1" />
      <!-- @bodyshell-example-end -->
      <div class="gallery-row">
        <AppButton size="sm" :disabled="running" @click="rerun">
          <RotateCw :size="13" aria-hidden="true" />
          {{ t('gallery.agents.thinking.runAgain') }}
        </AppButton>
      </div>
      <p class="gallery-note">{{ t('gallery.agents.running.files') }}</p>
      <!-- @bodyshell-example file-tree -->
      <FileTree v-model:selected="selected" class="demo-narrow" :nodes="TREE" />
      <!-- @bodyshell-example-end -->
      <i18n-t scope="global" keypath="gallery.agents.running.chosen" tag="p" class="gallery-note">
        <template #file>
          <code class="gallery-name">{{ selected }}</code>
        </template>
      </i18n-t>
      <p class="gallery-note">{{ t('gallery.agents.running.trace') }}</p>
      <!-- @bodyshell-example stack-trace -->
      <StackTrace :trace="TRACE" linkable @frame="openFrame" />
      <!-- @bodyshell-example-end -->
      <i18n-t v-if="opened !== ''" scope="global" keypath="gallery.agents.running.opened" tag="p" class="gallery-note">
        <template #location>
          <code class="gallery-name">{{ opened }}</code>
        </template>
      </i18n-t>
      <p class="gallery-note">{{ t('gallery.agents.running.tests') }}</p>
      <!-- @bodyshell-example test-results -->
      <TestResults :suites="suites" :duration="t('gallery.agents.seconds', { value: n(1.42) })" />
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection :title="t('gallery.agents.sections.questions')" files="QuestionCard">
      <p class="gallery-note">{{ t('gallery.agents.questions.one') }}</p>
      <!-- @bodyshell-example question-card -->
      <QuestionCard
        class="demo-narrow"
        :question="t('gallery.agents.questions.database')"
        :description="t('gallery.agents.questions.databaseDescription')"
        :options="databases"
        allow-other
        skippable
        :answer="database"
        @submit="answerDatabase"
        @skip="database = t('gallery.agents.questions.skipped')"
      />
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">{{ t('gallery.agents.questions.several') }}</p>
      <QuestionCard
        class="demo-narrow"
        :question="t('gallery.agents.questions.scope')"
        :options="scopes"
        multiple
        :answer="scope"
        @submit="scope = labelsOf(scopes, $event).join(', ')"
      />
      <div v-if="database !== undefined || scope !== undefined" class="gallery-row">
        <AppButton
          variant="ghost"
          size="sm"
          @click="
            database = undefined;
            scope = undefined
          "
        >
          {{ t('gallery.agents.questions.again') }}
        </AppButton>
      </div>
    </GallerySection>
  </div>
</template>

<style scoped>
.demo-narrow {
  max-width: 448px;
}
</style>
