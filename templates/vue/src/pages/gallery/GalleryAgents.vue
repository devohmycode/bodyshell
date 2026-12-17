<script setup lang="ts">
// The gallery's family for AI products, first part: a conversation that
// runs on a script (no model is called), the messages on their own, then
// how an agent shows that it thinks and what it plans.
import { Globe, Image, Paperclip, Search, Sparkles } from '@lucide/vue'
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, useId } from 'vue'
import CommandPalette from '@/components/ui/CommandPalette.vue'
import { createShortcutRouter, sameShortcut, shortcutText } from '@/components/ui/shared/commands'
import { afterPalette, agentCommands } from './agent-commands'
import { useI18n } from 'vue-i18n'
import AgentActivity, { type ActivityItem } from '@/components/ui/AgentActivity.vue'
import AppButton from '@/components/ui/AppButton.vue'
import ChatMessage from '@/components/ui/ChatMessage.vue'
import ContextMeter, { type ContextSegment } from '@/components/ui/ContextMeter.vue'
import type { MenuItem } from '@/components/ui/DropdownMenu.vue'
import MessageActions, { type Feedback } from '@/components/ui/MessageActions.vue'
import MessageScroller from '@/components/ui/MessageScroller.vue'
import PromptInput from '@/components/ui/PromptInput.vue'
import ResponseStream from '@/components/ui/ResponseStream.vue'
import RunActivity, { type RunTask } from '@/components/ui/RunActivity.vue'
import SuggestionChips from '@/components/ui/SuggestionChips.vue'
import ThinkingLoader from '@/components/ui/ThinkingLoader.vue'
import TodoList, { type TodoItem, type TodoStatus } from '@/components/ui/TodoList.vue'
import ToolCall from '@/components/ui/ToolCall.vue'
import GallerySection from './GallerySection.vue'

const { t, n } = useI18n()

const keys = ['Mod', 'K']
const shortcuts = createShortcutRouter()
const catalog = shallowRef<ReturnType<typeof agentCommands>>()
let cancel = () => {}
function show() {
  cancel()
  catalog.value = agentCommands({
    title: t('gallery.agents.paletteCommands.title'),
    call: t('gallery.agents.paletteCommands.call'),
    request: t('gallery.agents.paletteCommands.request'),
    compare: t('gallery.agents.paletteCommands.compare'),
  })
}
function selectAction(id: string) {
  const active = catalog.value
  cancel = afterPalette(() => active?.run('agent', 'palette', id))
}
const opened = ref(false)
function togglePalette() {
  if (!opened.value) show()
  opened.value = !opened.value
  return true
}
const toggle = { claims: (input: readonly string[]) => sameShortcut(input, keys), run: togglePalette }
shortcuts.add({ ...toggle, layer: 'page' })
shortcuts.add({ ...toggle, layer: 'dialog', active: () => opened.value })
let stopShortcuts = () => {}
onMounted(() => {
  stopShortcuts = shortcuts.listen()
})
onBeforeUnmount(() => {
  cancel()
  stopShortcuts()
})

// Every replay of this page runs on timers; they stop with the page.
const timers = new Set<number>()
function later(run: () => void, delay: number) {
  const id = window.setTimeout(() => {
    timers.delete(id)
    run()
  }, delay)
  timers.add(id)
  return id
}
onBeforeUnmount(() => timers.forEach((id) => window.clearTimeout(id)))

/* Conversation */

const actions = computed<MenuItem[]>(() => [
  { id: 'file', label: t('gallery.agents.actions.file'), icon: Paperclip },
  { id: 'image', label: t('gallery.agents.actions.image'), icon: Image },
  { id: 'web', label: t('gallery.agents.actions.web'), icon: Globe },
])

// The answer is written in the language of the moment; a turn keeps how much of it has arrived.
const answer = computed(() => [t('gallery.agents.answer.first'), t('gallery.agents.answer.second')].join('\n\n'))

const followUps = computed(() => [
  t('gallery.agents.followUps.font'),
  t('gallery.agents.followUps.veil'),
  t('gallery.agents.followUps.rename'),
])
const phases = computed(() => [
  t('gallery.agents.phases.thinking'),
  t('gallery.agents.phases.reading'),
  t('gallery.agents.phases.writing'),
])

const CONTEXT = [
  { id: 'instructions', tokens: 6_200 },
  { id: 'files', tokens: 41_000 },
  { id: 'conversation', tokens: 28_500 },
  { id: 'tools', tokens: 12_300 },
] as const
const context = computed<ContextSegment[]>(() =>
  CONTEXT.map(({ id, tokens }) => ({
    label: t(`gallery.agents.context.${id}`),
    tokens,
  })),
)

/** Seconds as the language writes them: 1.4 s in English, 1,4 s in French. */
const seconds = (value: number) => t('gallery.agents.seconds', { value: n(value) })

// What the search tool is shown to receive and to return.
const SEARCH = JSON.stringify({ query: '--accent', path: 'src/styles' }, null, 2)
const FOUND = 'src/styles/theme.css:12\nsrc/styles/theme.css:64'

type Stage = 'thinking' | 'tool' | 'streaming' | 'complete'

interface Turn {
  id: number
  /** What was asked; the sample question when there is none. */
  question?: string
  stage: Stage
  /** How much of the answer has arrived, in characters. */
  shown: number
  /** Seconds of thought, for a turn that was over before the page opened. */
  seconds?: number
  feedback: Feedback
  stoppedAt?: Stage
}

const thread = useId()
const messageId = (id: number) => `${thread}-question-${id}`
function backToMessage(id: number) {
  const message = document.getElementById(messageId(id))
  message?.scrollIntoView({ block: 'center', behavior: 'instant' })
  message?.focus({ preventScroll: true })
}

// The two reads start together. Keep their results in start order, even though
// the second one finishes first. Only the original run has a failed check.
function tasksFor(turn: Turn): RunTask[] {
  const pending = turn.stage === 'tool' || turn.stoppedAt === 'tool'
  const read = (duration: number, result: string) =>
    pending
      ? { status: turn.stoppedAt ? ('cancelled' as const) : ('running' as const) }
      : { status: 'success' as const, duration: seconds(duration), result }
  const reads: RunTask = {
    id: 'read',
    kind: 'read',
    title: t('gallery.agents.run.read'),
    parallel: true,
    calls: [
      { id: 'theme', name: 'read_file', target: 'src/styles/theme.css', ...read(0.8, 'color: hsl(var(--accent));') },
      {
        id: 'frost',
        name: 'read_file',
        target: 'src/styles/frost.css',
        ...read(0.3, 'background: hsl(var(--panel) / var(--panel-alpha));'),
      },
    ],
  }
  const search: RunTask = {
    id: 'search',
    kind: 'search',
    title: t('gallery.agents.toolSummary', { query: '--accent', folder: 'src/styles' }),
    calls: [{ id: 'query', name: 'search_files', target: '--accent', ...read(1.4, FOUND) }],
  }
  if (pending) return [search, reads]
  return [
    search,
    reads,
    {
      id: 'check',
      kind: 'tool',
      title: t('gallery.agents.run.check'),
      calls: [
        {
          id: 'contrast',
          name: 'check_contrast',
          target: 'src/styles',
          duration: seconds(0.6),
          ...(turn.seconds === undefined
            ? { status: 'success', result: t('gallery.agents.run.passed') }
            : { status: 'error', error: t('gallery.agents.run.unavailable') }),
        },
      ],
    },
  ]
}

const turns = ref<Turn[]>([{ id: 0, stage: 'complete', shown: Number.MAX_SAFE_INTEGER, seconds: 2, feedback: null }])
const draft = ref('')
const live = computed(() => turns.value[turns.value.length - 1])
const busy = computed(() => live.value !== undefined && live.value.stage !== 'complete')
let script: number | undefined

// The script: think, call a tool, write the answer a few letters at a time.
function play() {
  window.clearTimeout(script)
  const turn = live.value
  if (turn === undefined || turn.stage === 'complete') return
  if (turn.stage === 'streaming') {
    script = later(() => {
      turn.shown = Math.min(turn.shown + 4, answer.value.length)
      if (turn.shown >= answer.value.length) turn.stage = 'complete'
      play()
    }, 40)
    return
  }
  script = later(
    () => {
      turn.stage = turn.stage === 'thinking' ? 'tool' : 'streaming'
      play()
    },
    turn.stage === 'thinking' ? 2400 : 1400,
  )
}

function ask(question: string) {
  turns.value.push({ id: turns.value.length, question, stage: 'thinking', shown: 0, feedback: null })
  play()
}

function stop() {
  window.clearTimeout(script)
  if (live.value) {
    live.value.stoppedAt = live.value.stage
    live.value.stage = 'complete'
  }
}

function retry(turn: Turn) {
  if (turn.id !== live.value?.id) return
  turn.stage = 'thinking'
  turn.shown = 0
  turn.seconds = undefined
  turn.stoppedAt = undefined
  play()
}

/* Thinking, activity and plan */

const steps = computed<ActivityItem[]>(() => [
  { id: 'plan', kind: 'thought', text: t('gallery.agents.steps.plan', { folder: 'src/styles' }) },
  {
    id: 'search',
    kind: 'search',
    text: t('gallery.agents.steps.search', { query: '--accent' }),
    detail: t('gallery.agents.steps.found'),
  },
  {
    id: 'read',
    kind: 'read',
    text: t('gallery.agents.steps.read', { file: 'theme.css' }),
    detail: 'src/styles/theme.css',
  },
  { id: 'edit', kind: 'edit', text: t('gallery.agents.steps.edit'), detail: 'src/styles/theme.css' },
  { id: 'check', kind: 'tool', text: t('gallery.agents.steps.check'), detail: 'npm run typecheck' },
])

const PLAN = ['read', 'derive', 'add', 'contrasts', 'readme'] as const

const thought = ref(false)
const shownSteps = ref(steps.value.length)
const at = ref(2)
const working = computed(() => shownSteps.value < steps.value.length)

// The log replays: one more row every 900 ms.
function replaySteps() {
  shownSteps.value = 0
  const next = () => {
    shownSteps.value += 1
    if (shownSteps.value < steps.value.length) later(next, 900)
  }
  later(next, 900)
}

const todos = computed<TodoItem[]>(() =>
  PLAN.map((id, index) => {
    const status: TodoStatus =
      index === 3 && at.value > 3
        ? 'cancelled'
        : index < at.value
          ? 'completed'
          : index === at.value
            ? 'in-progress'
            : 'pending'
    return { id, text: t(`gallery.agents.plan.${id}`), status }
  }),
)
</script>

<template>
  <div class="stack">
    <div class="gallery-row">
      <AppButton @click="togglePalette"
        >{{ t('gallery.agents.paletteCommands.title') }} <kbd>{{ shortcutText(keys) }}</kbd></AppButton
      >
      <CommandPalette
        v-if="catalog"
        v-model:open="opened"
        :title="t('gallery.agents.paletteCommands.title')"
        :groups="catalog.groups('agent')"
        @select="selectAction"
      />
    </div>
    <GallerySection
      :title="t('gallery.agents.sections.conversation')"
      files="MessageScroller · ChatMessage · PromptInput · SuggestionChips · ResponseStream · MessageActions"
    >
      <p class="gallery-note">
        {{ t('gallery.agents.intro') }}
      </p>
      <div class="demo-chat">
        <!-- @bodyshell-example message-scroller -->
        <MessageScroller
          class="demo-chat__thread"
          :announcement="live?.id ? t(`gallery.agents.milestones.${live.stoppedAt ? 'stopped' : live.stage}`) : ''"
        >
          <template v-for="turn in turns" :key="turn.id">
            <ChatMessage
              :id="messageId(turn.id)"
              from="user"
              tabindex="-1"
              class="demo-question"
              :animate-in="turn.seconds === undefined"
            >
              {{ turn.question ?? t('gallery.agents.question') }}
            </ChatMessage>
            <ChatMessage from="assistant" :animate-in="turn.seconds === undefined">
              <template #avatar>
                <span class="demo-avatar"><Sparkles :size="14" aria-hidden="true" /></span>
              </template>
              <div class="demo-turn">
                <ThinkingLoader
                  variant="plain"
                  :phases="phases"
                  :interval="800"
                  :done="turn.stage !== 'thinking'"
                  :duration="turn.seconds"
                />
                <ToolCall
                  v-if="turn.stage !== 'thinking' && turn.stoppedAt !== 'thinking'"
                  name="search_files"
                  :summary="t('gallery.agents.toolSummary', { query: '--accent', folder: 'src/styles' })"
                  :status="turn.stage === 'tool' ? 'running' : turn.stoppedAt === 'tool' ? 'cancelled' : 'success'"
                  :duration="turn.stage === 'tool' || turn.stoppedAt === 'tool' ? undefined : seconds(1.4)"
                  :input="SEARCH"
                  :output="turn.stage === 'tool' || turn.stoppedAt === 'tool' ? undefined : FOUND"
                >
                  <template #icon>
                    <Search :size="14" aria-hidden="true" />
                  </template>
                </ToolCall>
                <!-- @bodyshell-example response-stream -->
                <ResponseStream
                  v-if="turn.stage === 'streaming' || turn.stage === 'complete'"
                  :text="answer.slice(0, turn.shown)"
                  :status="turn.stage === 'streaming' ? 'streaming' : 'complete'"
                />
                <!-- @bodyshell-example-end -->
              </div>
              <template v-if="turn.stage === 'complete'" #footer>
                <!-- @bodyshell-example message-actions -->
                <MessageActions
                  v-model:feedback="turn.feedback"
                  :text="answer.slice(0, turn.shown)"
                  regenerable
                  :label="t('gallery.agents.answerActions')"
                  @regenerate="retry(turn)"
                />
                <!-- @bodyshell-example-end -->
              </template>
            </ChatMessage>
          </template>
        </MessageScroller>
        <!-- @bodyshell-example-end -->
        <div class="demo-chat__composer">
          <!-- @bodyshell-example suggestion-chips -->
          <SuggestionChips v-if="!busy" :items="followUps" :label="t('gallery.agents.suggested')" @select="ask" />
          <!-- @bodyshell-example-end -->
          <!-- @bodyshell-example prompt-input -->
          <PromptInput
            v-model="draft"
            :placeholder="t('gallery.agents.placeholder')"
            :actions="actions"
            :loading="busy"
            @submit="ask"
            @stop="stop"
          >
            <template #toolbar>
              <ContextMeter :segments="context" :limit="200_000" />
            </template>
          </PromptInput>
          <!-- @bodyshell-example-end -->
        </div>
      </div>
      <!-- @bodyshell-example run-activity -->
      <template v-for="turn in turns" :key="turn.id">
        <RunActivity
          v-if="turn.stage !== 'thinking' && turn.stoppedAt !== 'thinking'"
          :title="t('gallery.agents.run.title', { number: turn.id + 1 })"
          :duration="turn.stage === 'tool' || turn.stoppedAt === 'tool' ? undefined : seconds(1.4)"
          :status="turn.stage === 'tool' ? 'working' : 'complete'"
          :tasks="tasksFor(turn)"
          @return="backToMessage(turn.id)"
        />
      </template>
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection :title="t('gallery.agents.sections.messages')" files="ChatMessage">
      <!-- @bodyshell-example chat-message -->
      <ChatMessage from="user" variant="solid" :time="t('gallery.agents.messages.askedAt')">
        {{ t('gallery.agents.messages.question') }}
      </ChatMessage>
      <ChatMessage
        from="assistant"
        variant="soft"
        :name="t('gallery.agents.messages.assistant')"
        :time="t('gallery.agents.messages.answeredAt')"
      >
        {{ t('gallery.agents.messages.answer') }}
      </ChatMessage>
      <ChatMessage from="assistant" variant="outline">
        {{ t('gallery.agents.messages.outline') }}
      </ChatMessage>
      <ChatMessage from="assistant" variant="danger">
        {{ t('gallery.agents.messages.error') }}
      </ChatMessage>
      <ChatMessage from="assistant" variant="soft" typing />
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection
      :title="t('gallery.agents.sections.thinking')"
      files="ThinkingLoader · AgentActivity · TodoList"
      layout="grid"
    >
      <div class="gallery-column">
        <p class="gallery-note">{{ t('gallery.agents.thinking.indicator') }}</p>
        <div class="gallery-row">
          <!-- @bodyshell-example thinking-loader -->
          <ThinkingLoader :phases="phases" loop :done="thought" />
          <!-- @bodyshell-example-end -->
          <AppButton variant="ghost" size="sm" @click="thought = !thought">
            {{ thought ? t('gallery.agents.thinking.runAgain') : t('gallery.agents.thinking.finish') }}
          </AppButton>
        </div>
        <div class="gallery-head">
          <p class="gallery-note">{{ t('gallery.agents.thinking.activity') }}</p>
          <AppButton variant="ghost" size="sm" :disabled="working" @click="replaySteps">{{
            t('gallery.agents.thinking.replay')
          }}</AppButton>
        </div>
        <!-- @bodyshell-example agent-activity -->
        <AgentActivity :items="steps.slice(0, shownSteps)" :status="working ? 'working' : 'complete'" :duration="5" />
        <!-- @bodyshell-example-end -->
      </div>
      <div class="gallery-column">
        <div class="gallery-head">
          <p class="gallery-note">{{ t('gallery.agents.thinking.taskPlan') }}</p>
          <AppButton variant="ghost" size="sm" @click="at = at >= PLAN.length ? 0 : at + 1">
            {{ at >= PLAN.length ? t('gallery.agents.thinking.startOver') : t('gallery.agents.thinking.advance') }}
          </AppButton>
        </div>
        <!-- @bodyshell-example todo-list -->
        <TodoList :title="t('gallery.agents.thinking.todoTitle')" :items="todos" />
        <!-- @bodyshell-example-end -->
      </div>
    </GallerySection>
  </div>
</template>

<style scoped>
.demo-question:focus {
  outline: 2px solid hsl(var(--accent));
  outline-offset: 2px;
  border-radius: var(--radius);
}

.demo-chat {
  display: flex;
  overflow: hidden;
  height: 544px;
  flex-direction: column;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius-lg);
  background: hsl(var(--bg));
}

.demo-chat__thread {
  min-height: 0;
  flex: 1;
}

.demo-chat__composer {
  display: grid;
  padding: 12px;
  border-top: 1px solid hsl(var(--line));
  gap: 8px;
  grid-template-columns: minmax(0, 1fr);
}

.demo-avatar {
  display: flex;
  width: 28px;
  height: 28px;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius);
  background: hsl(var(--accent) / 16%);
}

.demo-turn {
  display: grid;
  gap: 8px;
  grid-template-columns: minmax(0, 1fr);
}
</style>
