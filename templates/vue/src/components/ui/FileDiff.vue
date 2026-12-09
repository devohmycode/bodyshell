<script setup lang="ts">
// A change to a file: its path, how many lines came and went, and the lines themselves with their
// old and new numbers, added ones on a green ground and removed ones on a red one. A tag shows while
// the change is still arriving.
// After the File Diff of beUI (MIT).
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import './shared/agent.css'

export interface DiffLine {
  type: 'added' | 'removed' | 'context'
  oldLine?: number
  newLine?: number
  content: string
}

const props = withDefaults(
  defineProps<{
    /** The file's path. */
    file: string
    lines: DiffLine[]
    status?: 'complete' | 'streaming'
    /** Any CSS length from which the lines scroll. */
    maxHeight?: string
  }>(),
  {
    status: 'complete',
    maxHeight: '260px',
  },
)

const { t } = useI18n()

const added = computed(() => props.lines.filter((line) => line.type === 'added').length)
const removed = computed(() => props.lines.filter((line) => line.type === 'removed').length)
</script>

<template>
  <figure class="diff" :data-status="status">
    <figcaption class="diff__head">
      <span class="diff__file">{{ file }}</span>
      <span v-if="status === 'streaming'" class="shimmer diff__writing">{{ t('agents.writing') }}</span>
      <span class="diff__stat tone-success">
        <span aria-hidden="true">+{{ added }}</span>
        <span class="visually-hidden">{{ t('agents.lines.added', added) }}</span>
      </span>
      <span class="diff__stat tone-danger">
        <span aria-hidden="true">−{{ removed }}</span>
        <span class="visually-hidden">{{ t('agents.lines.removed', removed) }}</span>
      </span>
    </figcaption>
    <div class="code-box diff__body" :style="{ maxHeight }" tabindex="0">
      <div v-for="(line, index) in lines" :key="index" class="diff__line" :data-type="line.type">
        <span class="diff__number" aria-hidden="true">{{ line.oldLine }}</span>
        <span class="diff__number" aria-hidden="true">{{ line.newLine }}</span>
        <span class="diff__mark" aria-hidden="true">{{
          line.type === 'added' ? '+' : line.type === 'removed' ? '−' : ''
        }}</span>
        <span class="diff__text"
          ><span v-if="line.type !== 'context'" class="visually-hidden"
            >{{ line.type === 'added' ? t('agents.lines.addedLine') : t('agents.lines.removedLine') }} </span
          >{{ line.content }}</span
        >
      </div>
    </div>
  </figure>
</template>

<style scoped>
.diff {
  overflow: hidden;
  margin: 0;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius-lg);
  background: hsl(var(--panel) / var(--panel-alpha));
}

.diff__head {
  display: flex;
  height: 34px;
  align-items: center;
  padding: 0 12px;
  border-bottom: 1px solid hsl(var(--line));
  gap: 10px;
}

.diff__file {
  overflow: hidden;
  min-width: 0;
  flex: 1;
  font-family: var(--font-mono);
  font-size: 0.76rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.diff__writing,
.diff__stat {
  flex: 0 0 auto;
  font-size: 0.76rem;
}

.diff__stat {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}

.diff__body {
  padding: 6px 0;
}

.diff__line {
  display: grid;
  min-width: fit-content;
  grid-template-columns: 3em 3em 1.4em minmax(0, 1fr);
}

.diff__line[data-type='added'] {
  background: hsl(var(--success) / 14%);
}

.diff__line[data-type='removed'] {
  background: hsl(var(--danger) / 14%);
}

.diff__number {
  padding-right: 8px;
  color: hsl(var(--muted) / 75%);
  text-align: end;
  user-select: none;
}

.diff__mark {
  color: hsl(var(--muted));
  text-align: center;
  user-select: none;
}

.diff__line[data-type='added'] .diff__mark {
  color: hsl(var(--success));
}

.diff__line[data-type='removed'] .diff__mark {
  color: hsl(var(--danger));
}

.diff__text {
  padding-right: 12px;
  white-space: pre;
}
</style>
