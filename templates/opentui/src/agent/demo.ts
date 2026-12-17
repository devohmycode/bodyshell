// The demo: a sample exchange played from a script, so that the Agent page is alive without a model. Each step waits
// some milliseconds on the clock (the renderer's, which the tests move by hand), then sends its event. An approval
// step pauses the script until the person answers; Deny plays the step's `denied` steps instead of the rest. The
// first message plays FIRST, every later one SECOND, which calls the same tool again (Always allow then spares the
// question).
//
// The exchange is data, in English only: the labels of the page are in the catalogues. Replace this file's source
// with your own (source.ts says how) and keep the page.

import type { Clock, TimerHandle } from '@opentui/core';
import type { AgentEvent, ApprovalEvent, DiffData, Task, TaskState } from './events.ts';
import type { AgentRun, AgentSource } from './source.ts';

export type Step = { after: number; event: AgentEvent } | { after: number; ask: ApprovalEvent; denied: readonly Step[] };

export const DEMO_MODEL = 'demo-model';
const LIMIT = 200_000;

/** A text sent in pieces (words, spaces and signs), `every` milliseconds apart. */
function pieces(text: string, every: number): Step[] {
  return (text.match(/\s+|\w+|[^\w\s]+/g) ?? []).map((piece) => ({ after: every, event: { type: 'text', piece } }));
}

const at = (after: number, event: AgentEvent): Step => ({ after, event });

const TASKS = ['Read the module', 'Rename it', 'Run the tests'];
const plan = (...states: TaskState[]): AgentEvent => ({
  type: 'plan',
  tasks: TASKS.map((title, i): Task => ({ title, state: states[i] ?? 'waiting' })),
});

const SETTINGS_RS = `// The settings kept between launches, in settings.toml of the
// app's configuration folder. A missing or unreadable file gives
// the defaults; a value the app does not know gives its default.

use std::path::PathBuf;

use serde::{Deserialize, Serialize};

/// What the Appearance page changes.
#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(default)]
pub struct Settings {
    pub theme: String,
    pub language: String,
    pub symbols: String,
    pub pane: bool,
}

impl Settings {
    pub fn path() -> PathBuf {
        crate::config_dir().join("settings.toml")
    }
}`;

const RENAME: DiffData = {
  path: 'src/settings.rs',
  lines: [
    { kind: 'context', number: 12, text: 'pub struct Settings {' },
    { kind: 'remove', number: 13, text: '    pub theme: String,' },
    { kind: 'add', number: 13, text: '    pub theme: Theme,' },
    { kind: 'context', number: 14, text: '    pub language: String,' },
  ],
};

const TESTS = `running 12 tests
test settings::tests::defaults_when_missing ... ok
test settings::tests::unknown_value_gives_default ... ok
test settings::tests::written_then_read_back ... ok
test settings::tests::theme_is_an_enum ... ok
test theme::tests::palette_has_nine_colours ... ok
test theme::tests::fallbacks_for_256_colours ... ok
test theme::tests::fallbacks_for_16_colours ... ok
test i18n::tests::every_text_has_its_french ... ok
test i18n::tests::no_orphan_translation ... ok
test app::tests::fits_in_80_by_24 ... ok
test app::tests::too_small_below_60_by_20 ... ok
test app::tests::keys_of_the_pane ... ok

test result: ok. 12 passed; 0 failed; 0 ignored`;

const COMMENT: DiffData = {
  path: 'src/theme.rs',
  lines: [
    { kind: 'add', number: 1, text: '/// The three choices of the Appearance page.' },
    { kind: 'context', number: 2, text: 'pub enum Theme {' },
  ],
};

/** The first exchange: think, plan, read, ask before editing, edit, run the tests. */
export const FIRST: readonly Step[] = [
  at(300, { type: 'message', who: 'assistant', text: '' }),
  at(300, { type: 'reasoning', text: 'The field is read in two places, ' }),
  at(600, { type: 'reasoning', text: 'and one test names it.' }),
  at(3400, { type: 'reasoning-end' }),
  ...pieces("I'll rename the module, then run the tests.", 60),
  at(200, plan('running', 'waiting', 'waiting')),
  at(100, { type: 'usage', used: 8_200, limit: LIMIT }),
  at(300, { type: 'tool-start', id: 'read', name: 'read_file', summary: 'src/settings.rs' }),
  at(200, { type: 'tool-end', id: 'read', state: 'done', result: { kind: 'code', code: { language: 'rust', text: SETTINGS_RS } }, seconds: 0.2 }),
  at(200, plan('done', 'running', 'waiting')),
  at(100, { type: 'usage', used: 12_400, limit: LIMIT }),
  {
    after: 300,
    ask: { type: 'approval', id: 'edit', tool: 'edit_file', touches: 'src/settings.rs  +1 -1', risk: 'low' },
    denied: [
      at(300, { type: 'tool-end', id: 'edit', state: 'cancelled', seconds: 0 }),
      at(100, plan('done', 'cancelled', 'cancelled')),
      at(100, { type: 'done' }),
    ],
  },
  at(200, { type: 'tool-start', id: 'edit', name: 'edit_file', summary: 'src/settings.rs' }),
  at(100, { type: 'tool-end', id: 'edit', state: 'done', result: { kind: 'diff', diff: RENAME }, seconds: 0.1 }),
  at(200, plan('done', 'done', 'running')),
  at(200, { type: 'tool-start', id: 'tests', name: 'run_tests', summary: 'cargo test', args: 'cargo test --all' }),
  at(3400, { type: 'tool-end', id: 'tests', state: 'done', result: { kind: 'text', text: TESTS }, seconds: 3.4 }),
  at(200, plan('done', 'done', 'done')),
  at(100, { type: 'usage', used: 15_100, limit: LIMIT }),
  ...pieces('Done: `Settings.theme` is now a `Theme`, and the 12 tests pass.', 60),
  at(200, { type: 'done' }),
];

/** The second, shorter exchange: show the type, then call edit_file again. */
export const SECOND: readonly Step[] = [
  at(300, { type: 'message', who: 'assistant', text: '' }),
  at(100, { type: 'usage', used: 18_200, limit: LIMIT }),
  ...pieces('It is an enum with the three choices of the Appearance page:\n', 60),
  ...pieces('```rust\npub enum Theme {\n    System,\n    Dark,\n    Light,\n}\n```\n', 120),
  {
    after: 300,
    ask: { type: 'approval', id: 'comment', tool: 'edit_file', touches: 'src/theme.rs  +1 -0', risk: 'low' },
    denied: [at(300, { type: 'tool-end', id: 'comment', state: 'cancelled', seconds: 0 }), at(100, { type: 'done' })],
  },
  at(200, { type: 'tool-start', id: 'comment', name: 'edit_file', summary: 'src/theme.rs' }),
  at(100, { type: 'tool-end', id: 'comment', state: 'done', result: { kind: 'diff', diff: COMMENT }, seconds: 0.1 }),
  ...pieces('I also gave it a comment that says where it is chosen.', 60),
  at(100, { type: 'usage', used: 19_000, limit: LIMIT }),
  at(200, { type: 'done' }),
];

/** Plays steps on a clock; answer() resumes after an approval, stop() drops what is left. */
export function play(steps: readonly Step[], clock: Clock, emit: (event: AgentEvent) => void): AgentRun {
  let queue = [...steps];
  let timer: TimerHandle | null = null;
  let waiting: { id: string; denied: readonly Step[] } | null = null;
  let stopped = false;
  const next = () => {
    if (stopped || waiting) return;
    const step = queue.shift();
    if (!step) return;
    timer = clock.setTimeout(() => {
      timer = null;
      if ('ask' in step) {
        // Waiting first: the page may answer at once (Always allow), from inside emit.
        waiting = { id: step.ask.id, denied: step.denied };
        emit(step.ask);
      } else {
        emit(step.event);
        next();
      }
    }, step.after);
  };
  next();
  return {
    answer(id, decision) {
      if (!waiting || waiting.id !== id) return;
      const { denied } = waiting;
      waiting = null;
      if (decision === 'deny') queue = [...denied];
      next();
    },
    stop() {
      stopped = true;
      if (timer !== null) clock.clearTimeout(timer);
      timer = null;
    },
  };
}

/** The demo as a source of events: FIRST for the first message, SECOND for every later one. */
export function createDemoSource(clock: Clock): AgentSource {
  let sent = 0;
  let retry: readonly Step[] = FIRST;
  const tests = (fail: boolean): Step[] => [
    at(0, { type: 'message', who: 'assistant', text: '' }),
    at(100, { type: 'tool-start', id: 'tests', name: 'run_tests', summary: 'cargo test' }),
    at(1000, { type: 'tool-end', id: 'tests', state: fail ? 'failed' : 'done', seconds: 1 }),
    ...(fail
      ? [at(0, { type: 'error', message: 'Test runner offline.' })]
      : [at(0, { type: 'text', piece: '12 passed, 0 failed.' }), at(0, { type: 'done' })]),
  ];
  return {
    model: DEMO_MODEL,
    start(_message, emit) {
      sent += 1;
      retry = sent === 1 ? FIRST : SECOND;
      return play(retry, clock, emit);
    },
    simulateFailure(emit) {
      retry = tests(false);
      return play(tests(true), clock, emit);
    },
    resume(emit) {
      return play(retry, clock, emit);
    },
  };
}
