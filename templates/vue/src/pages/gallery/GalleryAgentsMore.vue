<script setup lang="ts">
// More of the gallery's family for AI products: what goes with a message
// (model, files, queue), what a reply carries (reasoning, versions,
// checkpoints), what a run leaves (terminal, files, failures, tests) and
// the questions an agent asks. Everything runs on a script.
import { Paperclip, RotateCw } from '@lucide/vue'
import { computed, onBeforeUnmount, ref } from 'vue'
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
import StackTrace, { type StackFrame } from '@/components/ui/StackTrace.vue'
import TerminalBlock from '@/components/ui/TerminalBlock.vue'
import TestResults, { type TestSuite } from '@/components/ui/TestResults.vue'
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

/* Around the input */

const MODELS: ModelOption[] = [
  { id: 'claude-opus', label: 'Claude Opus', provider: 'anthropic', description: 'Most capable', tag: '200 k' },
  { id: 'claude-sonnet', label: 'Claude Sonnet', provider: 'anthropic', description: 'Balanced', tag: '200 k' },
  { id: 'claude-haiku', label: 'Claude Haiku', provider: 'anthropic', description: 'Fast and light', tag: '200 k' },
  { id: 'gpt', label: 'GPT', provider: 'openai', description: 'General purpose', tag: '400 k' },
  { id: 'codex', label: 'Codex', provider: 'codex', description: 'For code', tag: '400 k' },
  { id: 'gemini-pro', label: 'Gemini Pro', provider: 'gemini', description: 'Long documents', tag: '1 M' },
  { id: 'gemini-flash', label: 'Gemini Flash', provider: 'gemini', description: 'Quick answers', tag: '1 M' },
  { id: 'mistral-large', label: 'Mistral Large', provider: 'mistral', description: 'Multilingual', tag: '128 k' },
  { id: 'grok', label: 'Grok', provider: 'grok', description: 'Current events', tag: '256 k' },
  { id: 'local', label: 'Local model', provider: 'ollama', description: 'On this machine', tag: '32 k' },
]

const EFFORTS: EffortOption[] = [
  { id: 'low', label: 'Low' },
  { id: 'medium', label: 'Medium' },
  { id: 'high', label: 'High' },
]

// A picture drawn here, so that the gallery loads nothing from the network.
const picture = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">'
  + '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">'
  + '<stop offset="0" stop-color="#5b6ee1"/><stop offset="1" stop-color="#d9508a"/>'
  + '</linearGradient></defs>'
  + '<rect width="96" height="96" fill="url(#g)"/>'
  + '<circle cx="68" cy="30" r="11" fill="#fff" fill-opacity=".85"/>'
  + '<path d="M0 96 34 52l20 22 14-12 28 34z" fill="#fff" fill-opacity=".55"/>'
  + '</svg>',
)}`

const FILES: AttachmentItem[] = [
  { id: 'shot', name: 'capture.png', type: 'image/png', size: '412 KB', url: picture },
  { id: 'spec', name: 'specification.pdf', type: 'application/pdf', size: '1.2 MB' },
  { id: 'data', name: 'ventes-2026.csv', type: 'text/csv', size: '88 KB' },
  { id: 'code', name: 'palette.ts', size: '3 KB' },
]

const ROWS: AttachmentItem[] = [
  { id: 'spec', name: 'specification.pdf', type: 'application/pdf', size: '1.2 MB' },
  { id: 'up', name: 'maquette.fig', size: '4.2 MB', progress: 0.42 },
  { id: 'big', name: 'archive.zip', size: '2.1 GB', error: 'Too large: 25 MB at most' },
]

const QUEUE: QueuedMessage[] = [
  { id: 'q1', text: 'Also add a high-contrast light theme.' },
  { id: 'q2', text: 'And check that the sidebar stays readable with these screenshots.', attachments: 2 },
  { id: 'q3', text: 'Then update the README.' },
]

const model = ref('claude-sonnet')
const effort = ref('medium')
const files = ref(FILES)
const progress = ref<number>()
const queue = ref(QUEUE)

const tiles = computed<AttachmentItem[]>(() => progress.value === undefined
  ? files.value
  : [...files.value, { id: 'new', name: 'maquette.fig', size: '4.2 MB', progress: progress.value < 1 ? progress.value : undefined }])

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
  queue.value = queue.value.filter(item => item.id !== id)
}

/* Reasoning, versions and checkpoints */

const THOUGHTS = 'The request is about the dark theme. The project already derives all its colours from two values, the background and the accent, so adding an entry to the catalogue is enough.\n\nWhat is left is checking the contrast of text on the accent, which depends on the chosen lightness.'

const VERSIONS = [
  'Add an entry to the theme catalogue with a dark background and your accent colour.',
  'Two colours are enough: the background and the accent. The rest of the palette is derived from them.',
  'Open Settings, Themes, then “New theme”: pick the background, the accent, and save.',
]

const thought = ref(THOUGHTS.length)
const thinking = computed(() => thought.value < THOUGHTS.length)
const version = ref(1)
const restoring = ref(false)

function replayThoughts() {
  thought.value = 0
  const next = () => {
    thought.value = Math.min(thought.value + 6, THOUGHTS.length)
    if (thought.value < THOUGHTS.length) later(next, 40)
  }
  later(next, 40)
}

function restore() {
  restoring.value = true
  later(() => {
    restoring.value = false
  }, 1400)
}

/* Runs */

const ESC = '\u001B'
const OUTPUT = [
  `${ESC}[2m> bodyshell@0.1.0 test${ESC}[0m`,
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

const SUITES: TestSuite[] = [
  {
    name: 'src/stores/app.test.ts',
    tests: [
      { name: 'loads the saved preferences', status: 'passed', duration: '6 ms' },
      {
        name: 'keeps the chosen theme after a reload',
        status: 'failed',
        duration: '31 ms',
        error: 'AssertionError: expected \'light\' to be \'dark\'\n  at src/stores/app.test.ts:48:27',
      },
      { name: 'ignores an unknown theme', status: 'passed', duration: '3 ms' },
      { name: 'migrates the old format', status: 'skipped' },
    ],
  },
  {
    name: 'src/theme/palette.test.ts',
    tests: [
      { name: 'derives the palette from the background and the accent', status: 'passed', duration: '9 ms' },
      { name: 'keeps text readable on the accent', status: 'passed', duration: '5 ms' },
    ],
  },
  {
    name: 'src/theme/color.test.ts',
    tests: [
      { name: 'reads a hexadecimal colour', status: 'passed', duration: '2 ms' },
      { name: 'rejects a malformed colour', status: 'passed', duration: '2 ms' },
    ],
  },
]

const lines = ref(OUTPUT.length)
const running = computed(() => lines.value < OUTPUT.length)
const output = computed(() => OUTPUT.slice(0, lines.value).map(line => `${line}\n`).join(''))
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

const DATABASES: QuestionOption[] = [
  { value: 'sqlite', label: 'SQLite', description: 'One file, nothing to install.' },
  { value: 'postgres', label: 'PostgreSQL', description: 'A server, for several users.' },
  { value: 'later', label: 'I do not know yet', description: 'Keep the data in memory for now.' },
]

const SCOPES: QuestionOption[] = [
  { value: 'src', label: 'The app code' },
  { value: 'tests', label: 'The tests' },
  { value: 'docs', label: 'The documentation' },
]

const database = ref<string>()
const scope = ref<string>()

function labelsOf(options: QuestionOption[], values: string[]) {
  return options.filter(option => values.includes(option.value)).map(option => option.label)
}

function answerDatabase(values: string[], other: string | undefined) {
  database.value = [...labelsOf(DATABASES, values), other].filter(Boolean).join(', ')
}
</script>

<template>
  <div class="stack">
    <GallerySection title="Around the prompt" files="ModelSelector · AttachmentList · MessageQueue">
      <p class="gallery-note">Model and effort picker</p>
      <div>
        <!-- @bodyshell-example model-selector -->
        <ModelSelector v-model="model" v-model:effort="effort" :models="MODELS" :efforts="EFFORTS" />
        <!-- @bodyshell-example-end -->
      </div>
      <p class="gallery-note">Attachments as tiles, with an upload in progress</p>
      <AttachmentList :items="tiles" removable @remove="files = files.filter(file => file.id !== $event)" />
      <div class="gallery-row">
        <AppButton size="sm" :disabled="progress !== undefined" @click="attach">
          <Paperclip :size="13" aria-hidden="true" />
          Attach a file
        </AppButton>
        <AppButton variant="ghost" size="sm" @click="files = FILES">Reset the files</AppButton>
      </div>
      <!-- @bodyshell-example attachment-list -->
      <p class="gallery-note">Inline, in a message</p>
      <AttachmentList :items="FILES.slice(0, 3)" variant="inline" />
      <p class="gallery-note">As a list, with an upload and a failure</p>
      <AttachmentList class="demo-narrow" :items="ROWS" variant="list" removable />
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">Messages waiting while an answer is written</p>
      <!-- @bodyshell-example message-queue -->
      <MessageQueue
        class="demo-narrow"
        :items="queue"
        sendable
        editable
        @send-now="drop"
        @edit="drop"
        @remove="drop"
      />
      <!-- @bodyshell-example-end -->
      <div v-if="queue.length < QUEUE.length" class="gallery-row">
        <AppButton variant="ghost" size="sm" @click="queue = QUEUE">Reset the queue</AppButton>
      </div>
    </GallerySection>

    <GallerySection
      title="Reasoning, versions and checkpoints"
      files="ReasoningBlock · MessageBranches · CheckpointMark"
    >
      <p class="gallery-note">The reasoning opens while it is written, then folds</p>
      <!-- @bodyshell-example reasoning-block -->
      <ReasoningBlock :streaming="thinking">{{ THOUGHTS.slice(0, thought) }}</ReasoningBlock>
      <!-- @bodyshell-example-end -->
      <div class="gallery-row">
        <AppButton size="sm" :disabled="thinking" @click="replayThoughts">
          <RotateCw :size="13" aria-hidden="true" />
          Replay
        </AppButton>
      </div>
      <p class="gallery-note">A regenerated answer keeps its versions</p>
      <!-- @bodyshell-example message-branches -->
      <ChatMessage from="assistant">
        {{ VERSIONS[version] }}
        <template #footer>
          <MessageBranches v-model="version" :count="VERSIONS.length" />
        </template>
      </ChatMessage>
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">A point to come back to</p>
      <!-- @bodyshell-example checkpoint-mark -->
      <CheckpointMark detail="2:32 pm, 3 files" restorable :restoring="restoring" @restore="restore" />
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection title="Running" files="TerminalBlock · FileTree · StackTrace · TestResults">
      <p class="gallery-note">A command and its output, as it comes</p>
      <!-- @bodyshell-example terminal-block -->
      <TerminalBlock command="npm test" :output="output" :status="running ? 'running' : 'error'" :exit-code="1" />
      <!-- @bodyshell-example-end -->
      <div class="gallery-row">
        <AppButton size="sm" :disabled="running" @click="rerun">
          <RotateCw :size="13" aria-hidden="true" />
          Run again
        </AppButton>
      </div>
      <p class="gallery-note">The files touched</p>
      <!-- @bodyshell-example file-tree -->
      <FileTree v-model:selected="selected" class="demo-narrow" :nodes="TREE" />
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">Chosen file: <code class="gallery-name">{{ selected }}</code></p>
      <p class="gallery-note">An error and its stack trace</p>
      <!-- @bodyshell-example stack-trace -->
      <StackTrace :trace="TRACE" linkable @frame="openFrame" />
      <!-- @bodyshell-example-end -->
      <p v-if="opened !== ''" class="gallery-note">
        Opened location: <code class="gallery-name">{{ opened }}</code>
      </p>
      <p class="gallery-note">Test results</p>
      <!-- @bodyshell-example test-results -->
      <TestResults :suites="SUITES" duration="1.42 s" />
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection title="Questions from the agent" files="QuestionCard">
      <p class="gallery-note">One choice, or another answer</p>
      <!-- @bodyshell-example question-card -->
      <QuestionCard
        class="demo-narrow"
        question="Which database for this project?"
        description="The choice decides how the data is stored."
        :options="DATABASES"
        allow-other
        skippable
        :answer="database"
        @submit="answerDatabase"
        @skip="database = 'Question skipped'"
      />
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">Several choices</p>
      <QuestionCard
        class="demo-narrow"
        question="What may I change?"
        :options="SCOPES"
        multiple
        :answer="scope"
        @submit="scope = labelsOf(SCOPES, $event).join(', ')"
      />
      <div v-if="database !== undefined || scope !== undefined" class="gallery-row">
        <AppButton variant="ghost" size="sm" @click="database = undefined; scope = undefined">
          Ask the questions again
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
