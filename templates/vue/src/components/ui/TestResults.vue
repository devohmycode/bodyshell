<script setup lang="ts">
// A test run by the agent: how many tests passed, failed, were skipped or are running, a bar in the
// same shares, then each suite, which folds open to its tests. A suite with a failure starts open,
// and a failed test shows its error.
// After the Test Results of AI Elements and AI Elements Vue (Apache 2.0).
import { ChevronDown, CircleCheck, CircleDashed, CircleX, LoaderCircle } from '@lucide/vue'
import { CollapsibleContent, CollapsibleRoot, CollapsibleTrigger } from 'reka-ui'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import './shared/agent.css'

export type TestStatus = 'passed' | 'failed' | 'skipped' | 'running'

export interface TestCase {
  name: string
  status: TestStatus
  /** How long it took, written out: "12 ms". */
  duration?: string
  /** Why it failed: the assertion's message, the trace. */
  error?: string
}

export interface TestSuite {
  name: string
  tests: TestCase[]
}

const props = defineProps<{
  suites: TestSuite[]
  /** How long the run took, written out: "2.4 s". */
  duration?: string
}>()

const { t } = useI18n()

const ORDER: TestStatus[] = ['failed', 'running', 'passed', 'skipped']

const ICONS = {
  passed: CircleCheck,
  failed: CircleX,
  skipped: CircleDashed,
  running: LoaderCircle,
} as const

function countOf(tests: TestCase[], status: TestStatus) {
  return tests.filter((test) => test.status === status).length
}

// A suite is as bad as its worst test.
function suiteStatus(suite: TestSuite): TestStatus {
  return ORDER.find((status) => countOf(suite.tests, status) > 0) ?? 'skipped'
}

const counts = computed(() => {
  const tests = props.suites.flatMap((suite) => suite.tests)
  return ORDER.map((status) => ({
    status,
    count: countOf(tests, status),
    text: t(`agents.tests.counts.${status}`, { count: countOf(tests, status) }),
  })).filter((entry) => entry.count > 0)
})

const summary = computed(() => t('agents.tests.summary', { list: counts.value.map((entry) => entry.text).join(', ') }))
</script>

<template>
  <div class="tests">
    <div class="tests__summary">
      <div class="tests__counts">
        <span v-for="entry in counts" :key="entry.status" class="tests__count" :data-status="entry.status">
          {{ entry.text }}
        </span>
        <span v-if="duration" class="tests__duration">{{ duration }}</span>
      </div>
      <div class="tests__bar" role="img" :aria-label="summary">
        <span
          v-for="entry in counts"
          :key="entry.status"
          class="tests__share"
          :data-status="entry.status"
          :style="{ flexGrow: entry.count }"
        />
      </div>
    </div>
    <CollapsibleRoot
      v-for="suite in suites"
      :key="suite.name"
      class="tests__suite"
      :data-status="suiteStatus(suite)"
      :default-open="suiteStatus(suite) === 'failed' || suiteStatus(suite) === 'running'"
    >
      <CollapsibleTrigger class="tests__trigger">
        <span class="tests__sign" :data-status="suiteStatus(suite)">
          <component :is="ICONS[suiteStatus(suite)]" :size="14" aria-hidden="true" />
          <span class="visually-hidden">{{ t(`agents.tests.states.${suiteStatus(suite)}`) }}</span>
        </span>
        <span class="tests__file">{{ suite.name }}</span>
        <span class="tests__score">{{
          t('agents.tests.score', { passed: countOf(suite.tests, 'passed'), total: suite.tests.length })
        }}</span>
        <ChevronDown class="fold-chevron tests__chevron" :size="14" aria-hidden="true" />
      </CollapsibleTrigger>
      <CollapsibleContent class="fold">
        <ul class="tests__list">
          <li v-for="test in suite.tests" :key="test.name" class="tests__case" :data-status="test.status">
            <span class="tests__sign" :data-status="test.status">
              <component :is="ICONS[test.status]" :size="14" aria-hidden="true" />
              <span class="visually-hidden">{{ t(`agents.tests.states.${test.status}`) }}</span>
            </span>
            <span class="tests__name">{{ test.name }}</span>
            <span class="tests__time">{{ test.duration }}</span>
            <pre v-if="test.error !== undefined" class="tests__error" tabindex="0">{{ test.error }}</pre>
          </li>
        </ul>
      </CollapsibleContent>
    </CollapsibleRoot>
  </div>
</template>

<style scoped>
.tests {
  display: grid;
  overflow: hidden;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius-lg);
  background: hsl(var(--panel) / var(--panel-alpha));
  font-size: 0.88rem;
  grid-template-columns: minmax(0, 1fr);
}

.tests__summary {
  display: grid;
  padding: 10px 12px;
  gap: 8px;
  grid-template-columns: minmax(0, 1fr);
}

.tests__counts {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 12px;
}

.tests__count {
  font-weight: 500;
}

.tests__count[data-status='passed'],
.tests__sign[data-status='passed'] {
  color: color-mix(in srgb, hsl(var(--success)) 65%, hsl(var(--fg)));
}

.tests__count[data-status='failed'],
.tests__sign[data-status='failed'] {
  color: color-mix(in srgb, hsl(var(--danger)) 70%, hsl(var(--fg)));
}

.tests__count[data-status='skipped'],
.tests__count[data-status='running'],
.tests__sign[data-status='skipped'],
.tests__sign[data-status='running'] {
  color: hsl(var(--muted));
}

.tests__duration {
  margin-left: auto;
  color: hsl(var(--muted));
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
}

.tests__bar {
  display: flex;
  overflow: hidden;
  height: 6px;
  border-radius: 999px;
  gap: 2px;
}

.tests__share {
  min-width: 4px;
  flex-basis: 0;
  border-radius: 999px;
}

.tests__share[data-status='passed'] {
  background: hsl(var(--success));
}

.tests__share[data-status='failed'] {
  background: hsl(var(--danger));
}

.tests__share[data-status='skipped'] {
  background: hsl(var(--muted) / 40%);
}

.tests__share[data-status='running'] {
  background: hsl(var(--accent) / 60%);
}

.tests__suite {
  display: grid;
  border-top: 1px solid hsl(var(--line));
  grid-template-columns: minmax(0, 1fr);
}

.tests__trigger {
  display: flex;
  width: 100%;
  align-items: center;
  padding: 6px 12px;
  border: 0;
  background: transparent;
  gap: 8px;
  text-align: start;
}

.tests__trigger:hover {
  background: hsl(var(--fg) / 5%);
}

.tests__trigger:focus-visible {
  outline-offset: -2px;
}

.tests__sign {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
}

.tests__sign[data-status='running'] svg {
  animation: agent-spin 1s linear infinite;
}

.tests__file {
  overflow: hidden;
  min-width: 0;
  flex: 1;
  font-family: var(--font-mono);
  font-size: 0.75rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tests__score,
.tests__time {
  flex: 0 0 auto;
  color: hsl(var(--muted));
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
}

.tests__chevron {
  color: hsl(var(--muted));
}

.tests__list {
  display: grid;
  padding: 0 12px 8px 32px;
  margin: 0;
  gap: 2px;
  grid-template-columns: minmax(0, 1fr);
  list-style: none;
}

.tests__case {
  display: grid;
  align-items: center;
  padding: 2px 0;
  column-gap: 8px;
  grid-template-columns: auto minmax(0, 1fr) auto;
}

.tests__name {
  overflow-wrap: anywhere;
}

.tests__case[data-status='skipped'] .tests__name {
  color: hsl(var(--muted));
}

.tests__error {
  overflow: auto;
  max-height: 160px;
  padding: 8px 10px;
  border-radius: var(--radius);
  margin: 2px 0 4px;
  background: hsl(var(--danger) / 12%);
  color: color-mix(in srgb, hsl(var(--danger)) 65%, hsl(var(--fg)));
  font-family: var(--font-mono);
  font-size: 0.75rem;
  grid-column: 2 / span 2;
  line-height: 1.65;
}

@media (prefers-reduced-motion: reduce) {
  .tests__sign[data-status='running'] svg {
    animation: none;
  }
}
</style>
