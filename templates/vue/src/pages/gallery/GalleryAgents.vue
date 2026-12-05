<script setup lang="ts">
// The gallery's family for AI products, first part: a conversation that
// runs on a script (no model is called), the messages on their own, then
// how an agent shows that it thinks and what it plans.
import { Globe, Image, Paperclip, Search, Sparkles } from '@lucide/vue'
import { computed, onBeforeUnmount, ref } from 'vue'
import AgentActivity, { type ActivityItem } from '@/components/ui/AgentActivity.vue'
import AppButton from '@/components/ui/AppButton.vue'
import ChatMessage from '@/components/ui/ChatMessage.vue'
import ContextMeter, { type ContextSegment } from '@/components/ui/ContextMeter.vue'
import type { MenuItem } from '@/components/ui/DropdownMenu.vue'
import MessageActions, { type Feedback } from '@/components/ui/MessageActions.vue'
import MessageScroller from '@/components/ui/MessageScroller.vue'
import PromptInput from '@/components/ui/PromptInput.vue'
import ResponseStream from '@/components/ui/ResponseStream.vue'
import SuggestionChips from '@/components/ui/SuggestionChips.vue'
import ThinkingLoader from '@/components/ui/ThinkingLoader.vue'
import TodoList, { type TodoItem, type TodoStatus } from '@/components/ui/TodoList.vue'
import ToolCall from '@/components/ui/ToolCall.vue'
import GallerySection from './GallerySection.vue'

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
onBeforeUnmount(() => timers.forEach(id => window.clearTimeout(id)))

/* Conversation */

const ACTIONS: MenuItem[] = [
  { id: 'file', label: 'Attach a file', icon: Paperclip },
  { id: 'image', label: 'Add an image', icon: Image },
  { id: 'web', label: 'Search the web', icon: Globe },
]

const QUESTION = 'How do I add a dark theme to the app?'

const ANSWER = `A theme fits in two colours: the background and the accent. The rest of the palette is derived from them, and text stays readable on every surface.

Add a block of variables to src/styles/theme.css, then pick the theme in Settings, Appearance. The change fades in, unless the system asks for reduced motion.`

const FOLLOW_UPS = ['Change the font', 'Turn on the veil', 'Rename the app']
const PHASES = ['Thinking', 'Reading the project', 'Writing the answer']

const CONTEXT: ContextSegment[] = [
  { label: 'Instructions', tokens: 6_200 },
  { label: 'Attached files', tokens: 41_000 },
  { label: 'Conversation', tokens: 28_500 },
  { label: 'Tool results', tokens: 12_300 },
]

// What the search tool is shown to receive and to return.
const SEARCH = JSON.stringify({ query: '--accent', path: 'src/styles' }, null, 2)
const FOUND = 'src/styles/theme.css:12\nsrc/styles/theme.css:64'

type Stage = 'thinking' | 'tool' | 'streaming' | 'complete'

interface Turn {
  id: number
  question: string
  stage: Stage
  /** How much of the answer has arrived, in characters. */
  shown: number
  /** Seconds of thought, for a turn that was over before the page opened. */
  seconds?: number
  feedback: Feedback
}

const turns = ref<Turn[]>([
  { id: 0, question: QUESTION, stage: 'complete', shown: ANSWER.length, seconds: 2, feedback: null },
])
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
      turn.shown = Math.min(turn.shown + 4, ANSWER.length)
      if (turn.shown >= ANSWER.length) turn.stage = 'complete'
      play()
    }, 40)
    return
  }
  script = later(() => {
    turn.stage = turn.stage === 'thinking' ? 'tool' : 'streaming'
    play()
  }, turn.stage === 'thinking' ? 2400 : 1400)
}

function ask(question: string) {
  turns.value.push({ id: turns.value.length, question, stage: 'thinking', shown: 0, feedback: null })
  play()
}

function stop() {
  window.clearTimeout(script)
  if (live.value) live.value.stage = 'complete'
}

function retry(turn: Turn) {
  if (turn.id !== live.value?.id) return
  turn.stage = 'thinking'
  turn.shown = 0
  turn.seconds = undefined
  play()
}

/* Thinking, activity and plan */

const STEPS: ActivityItem[] = [
  { id: 'plan', kind: 'thought', text: 'The theme is set in src/styles.' },
  { id: 'search', kind: 'search', text: 'Searching for “--accent”', detail: '2 files found' },
  { id: 'read', kind: 'read', text: 'Reading theme.css', detail: 'src/styles/theme.css' },
  { id: 'edit', kind: 'edit', text: 'Adding the dark theme', detail: 'src/styles/theme.css' },
  { id: 'check', kind: 'tool', text: 'Type check', detail: 'npm run typecheck' },
]

const PLAN = [
  'Read the theme tokens',
  'Derive the dark palette',
  'Add the theme to the list',
  'Check the contrasts',
  'Document it in the README',
]

const thought = ref(false)
const shownSteps = ref(STEPS.length)
const at = ref(2)
const working = computed(() => shownSteps.value < STEPS.length)

// The log replays: one more row every 900 ms.
function replaySteps() {
  shownSteps.value = 0
  const next = () => {
    shownSteps.value += 1
    if (shownSteps.value < STEPS.length) later(next, 900)
  }
  later(next, 900)
}

const todos = computed<TodoItem[]>(() => PLAN.map((text, index) => {
  const status: TodoStatus = index === 3 && at.value > 3
    ? 'cancelled'
    : index < at.value ? 'completed' : index === at.value ? 'in-progress' : 'pending'
  return { id: text, text, status }
}))
</script>

<template>
  <div class="stack">
    <GallerySection
      title="Conversation"
      files="MessageScroller · ChatMessage · PromptInput · SuggestionChips · ResponseStream · MessageActions"
    >
      <p class="gallery-note">
        A conversation played by a script: no model is called. Send a message to watch the thinking, the tool call and then the answer arrive.
      </p>
      <div class="demo-chat">
        <!-- @bodyshell-example message-scroller -->
        <MessageScroller class="demo-chat__thread">
          <template v-for="turn in turns" :key="turn.id">
            <ChatMessage from="user" :animate-in="turn.seconds === undefined">
              {{ turn.question }}
            </ChatMessage>
            <ChatMessage from="assistant" :animate-in="turn.seconds === undefined">
              <template #avatar>
                <span class="demo-avatar"><Sparkles :size="14" aria-hidden="true" /></span>
              </template>
              <div class="demo-turn">
                <ThinkingLoader
                  variant="plain"
                  :phases="PHASES"
                  :interval="800"
                  :done="turn.stage !== 'thinking'"
                  :duration="turn.seconds"
                />
                <ToolCall
                  v-if="turn.stage !== 'thinking'"
                  name="search_files"
                  summary="Searching for “--accent” in src/styles"
                  :status="turn.stage === 'tool' ? 'running' : 'success'"
                  :duration="turn.stage === 'tool' ? undefined : '1.4 s'"
                  :input="SEARCH"
                  :output="FOUND"
                >
                  <template #icon>
                    <Search :size="14" aria-hidden="true" />
                  </template>
                </ToolCall>
                <!-- @bodyshell-example response-stream -->
                <ResponseStream
                  v-if="turn.stage === 'streaming' || turn.stage === 'complete'"
                  :text="ANSWER.slice(0, turn.shown)"
                  :status="turn.stage === 'streaming' ? 'streaming' : 'complete'"
                />
                <!-- @bodyshell-example-end -->
              </div>
              <template v-if="turn.stage === 'complete'" #footer>
                <!-- @bodyshell-example message-actions -->
                <MessageActions
                  v-model:feedback="turn.feedback"
                  :text="ANSWER.slice(0, turn.shown)"
                  regenerable
                  label="Answer actions"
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
          <SuggestionChips v-if="!busy" :items="FOLLOW_UPS" label="Suggested questions" @select="ask" />
          <!-- @bodyshell-example-end -->
          <!-- @bodyshell-example prompt-input -->
          <PromptInput
            v-model="draft"
            placeholder="Ask a question…"
            :actions="ACTIONS"
            :loading="busy"
            @submit="ask"
            @stop="stop"
          >
            <template #toolbar>
              <ContextMeter :segments="CONTEXT" :limit="200_000" />
            </template>
          </PromptInput>
          <!-- @bodyshell-example-end -->
        </div>
      </div>
    </GallerySection>

    <GallerySection title="Messages" files="ChatMessage">
      <!-- @bodyshell-example chat-message -->
      <ChatMessage from="user" variant="solid" time="10:41">
        Can you sum up this morning's meeting?
      </ChatMessage>
      <ChatMessage from="assistant" variant="soft" name="Bodyshell" time="10:42">
        Three decisions: the dark theme ships on Monday, the sidebar keeps its width, and the veil stays off by default.
      </ChatMessage>
      <ChatMessage from="assistant" variant="outline">
        An outlined bubble, for a note or a quote.
      </ChatMessage>
      <ChatMessage from="assistant" variant="danger">
        The answer could not be generated. Try again in a moment.
      </ChatMessage>
      <ChatMessage from="assistant" variant="soft" typing />
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection title="Thinking and plan" files="ThinkingLoader · AgentActivity · TodoList" layout="grid">
      <div class="gallery-column">
        <p class="gallery-note">Thinking indicator</p>
        <div class="gallery-row">
          <!-- @bodyshell-example thinking-loader -->
          <ThinkingLoader :phases="PHASES" loop :done="thought" />
          <!-- @bodyshell-example-end -->
          <AppButton variant="ghost" size="sm" @click="thought = !thought">
            {{ thought ? 'Run again' : 'Finish' }}
          </AppButton>
        </div>
        <div class="gallery-head">
          <p class="gallery-note">Agent activity</p>
          <AppButton variant="ghost" size="sm" :disabled="working" @click="replaySteps">Replay</AppButton>
        </div>
        <!-- @bodyshell-example agent-activity -->
        <AgentActivity :items="STEPS.slice(0, shownSteps)" :status="working ? 'working' : 'complete'" :duration="5" />
        <!-- @bodyshell-example-end -->
      </div>
      <div class="gallery-column">
        <div class="gallery-head">
          <p class="gallery-note">Task plan</p>
          <AppButton variant="ghost" size="sm" @click="at = at >= PLAN.length ? 0 : at + 1">
            {{ at >= PLAN.length ? 'Start over' : 'Advance one task' }}
          </AppButton>
        </div>
        <!-- @bodyshell-example todo-list -->
        <TodoList title="Add a dark theme" :items="todos" />
        <!-- @bodyshell-example-end -->
      </div>
    </GallerySection>
  </div>
</template>

<style scoped>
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
