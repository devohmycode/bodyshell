// The marks of the Agent page, in Unicode and in ASCII: one set for the state of a task and of a tool call, and the
// marks of folding, of text still arriving and of more below.

import type { ColorName } from '../theme/palette.ts';
import type { TaskState } from './events.ts';

export interface AgentMarks {
  state: Readonly<Record<TaskState, string>>;
  folded: string;
  unfolded: string;
  /** At the end of text still arriving. */
  streaming: string;
  /** Before "new", when something arrived below the part on screen. */
  more: string;
}

const UNICODE_MARKS: AgentMarks = {
  state: { waiting: '○', running: '●', done: '✓', failed: '✗', cancelled: '–' },
  folded: '▸',
  unfolded: '▾',
  streaming: '▍',
  more: '↓',
};

const ASCII_MARKS: AgentMarks = {
  state: { waiting: 'o', running: '*', done: '+', failed: 'x', cancelled: '-' },
  folded: '>',
  unfolded: 'v',
  streaming: '_',
  more: 'v',
};

export const agentMarks = (ascii: boolean): AgentMarks => (ascii ? ASCII_MARKS : UNICODE_MARKS);

export const STATE_TONE: Readonly<Record<TaskState, ColorName>> = {
  waiting: 'text-muted',
  running: 'accent',
  done: 'success',
  failed: 'danger',
  cancelled: 'text-muted',
};
