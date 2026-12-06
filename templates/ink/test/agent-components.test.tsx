// The eleven components of the Agent page, alone: how each is drawn, with Unicode and with ASCII symbols, and how
// those that take keys answer them.

import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { cleanup } from 'ink-testing-library';
import { useState } from 'react';
import { Approval } from '../src/agent/components/approval.js';
import { CodeBlock } from '../src/agent/components/code-block.js';
import { Composer, composerRows } from '../src/agent/components/composer.js';
import { Conversation } from '../src/agent/components/conversation.js';
import { Diff } from '../src/agent/components/diff.js';
import { Message } from '../src/agent/components/message.js';
import { Plan } from '../src/agent/components/plan.js';
import { Reasoning } from '../src/agent/components/reasoning.js';
import { StatusLine } from '../src/agent/components/status-line.js';
import { StreamingText } from '../src/agent/components/streaming-text.js';
import { ToolCall } from '../src/agent/components/tool-call.js';
import { applyEvent, emptyConversation, type AgentEvent, type Conversation as Data, type Decision, type DiffData, type Task, type Turn } from '../src/agent/events.js';
import { KEY, lines, press, renderUi, until } from './helpers.js';

afterEach(cleanup);

const both = [false, true] as const;
const DIFF: DiffData = {
  path: 'src/settings.rs',
  lines: [
    { kind: 'context', number: 12, text: 'pub struct Settings {' },
    { kind: 'remove', number: 13, text: '    pub theme: String,' },
    { kind: 'add', number: 13, text: '    pub theme: Theme,' },
    { kind: 'context', number: 14, text: '    pub language: String,' },
  ],
};
const TASKS: Task[] = [
  { title: 'Read the module', state: 'done' },
  { title: 'Rename it', state: 'running' },
  { title: 'Run the tests', state: 'waiting' },
  { title: 'Publish', state: 'failed' },
  { title: 'Celebrate', state: 'cancelled' },
];

describe('streaming text', () => {
  it('ends with ▍ (ASCII _) while it arrives, and with nothing once it has', () => {
    assert.equal(renderUi(<StreamingText text="I'll rename" streaming />).frame(), "I'll rename▍");
    assert.equal(renderUi(<StreamingText text="I'll rename" streaming />, { ascii: true }).frame(), "I'll rename_");
    assert.equal(renderUi(<StreamingText text="I'll rename the module." />).frame(), "I'll rename the module.");
  });
});

describe('reasoning', () => {
  it('says how long the model has thought while it thinks, with the thought so far', () => {
    for (const ascii of both) {
      const ellipsis = ascii ? '...' : '…';
      assert.deepEqual(lines(renderUi(<Reasoning text="Hm." seconds={null} elapsed={3} width={30} />, { ascii }).frame()), [`Thinking${ellipsis} 3 s`, '  Hm.']);
    }
  });

  it('then folds, and unfolds to its text', () => {
    assert.equal(renderUi(<Reasoning text="Hm." seconds={4} width={30} />).frame(), '▸ Thought for 4 s');
    assert.equal(renderUi(<Reasoning text="Hm." seconds={4} width={30} />, { ascii: true }).frame(), '> Thought for 4 s');
    assert.deepEqual(lines(renderUi(<Reasoning text="Hm." seconds={4} open width={30} />).frame()), ['▾ Thought for 4 s', '  Hm.']);
    assert.deepEqual(lines(renderUi(<Reasoning text="Hm." seconds={4} open width={30} />, { ascii: true }).frame()), ['v Thought for 4 s', '  Hm.']);
  });
});

describe('tool call', () => {
  it('is one line: mark, name, summary, and the duration on the right', () => {
    for (const ascii of both) {
      const line = renderUi(<ToolCall name="read_file" summary="src/settings.rs" state="done" seconds={0.2} width={54} />, { ascii }).frame();
      assert.equal(line, `${ascii ? '+' : '✓'} read_file  src/settings.rs${' '.repeat(21)}0.2 s`);
    }
  });

  it('shows the counts of its diff and the answer its approval got', () => {
    const line = (ascii: boolean) =>
      renderUi(<ToolCall name="edit_file" summary="src/settings.rs" state="done" seconds={0.1} answer="once" result={{ kind: 'diff', diff: DIFF }} width={88} />, { ascii }).frame();
    assert.match(line(false), /^✓ edit_file {2}src\/settings\.rs {2}\+1 -1 +allowed once · 0\.1 s$/);
    assert.match(line(true), /^\+ edit_file {2}src\/settings\.rs {2}\+1 -1 +allowed once \| 0\.1 s$/);
    assert.equal([...line(false)].length, 88);
  });

  it('marks each state, and is cut at the right edge with an ellipsis', () => {
    const marks = (ascii: boolean) =>
      (['waiting', 'running', 'done', 'failed', 'cancelled'] as const).map((state) => renderUi(<ToolCall name="t" summary="s" state={state} width={20} />, { ascii }).frame()[0]);
    assert.deepEqual(marks(false), ['○', '●', '✓', '✗', '–']);
    assert.deepEqual(marks(true), ['o', '*', '+', 'x', '-']);
    const long = 'a/very/long/path/that/does/not/fit/in/the/line.rs';
    assert.equal(renderUi(<ToolCall name="read_file" summary={long} state="done" seconds={0.2} width={40} />).frame(), '✓ read_file  a/very/long/path/tha… 0.2 s');
    assert.equal(renderUi(<ToolCall name="read_file" summary={long} state="done" seconds={0.2} width={40} />, { ascii: true }).frame(), '+ read_file  a/very/long/path/t... 0.2 s');
  });

  it('unfolded, shows its arguments and its result, twelve lines at most', () => {
    const result = Array.from({ length: 20 }, (_, i) => `line ${i + 1}`).join('\n');
    for (const ascii of both) {
      const shown = lines(renderUi(<ToolCall name="run_tests" summary="cargo test" args="cargo test --all" state="done" seconds={3.4} result={{ kind: 'text', text: result }} open width={40} />, { ascii }).frame());
      assert.equal(shown[1], '    cargo test --all');
      assert.equal(shown[2], '    line 1');
      assert.equal(shown[13], '    line 12');
      assert.equal(shown[14], `    ${ascii ? '...' : '…'} 8 more lines`);
      assert.equal(shown.length, 15);
    }
  });
});

describe('approval', () => {
  it('is a card with the tool, what it touches, the risk and three choices', () => {
    const card = (ascii: boolean) => lines(renderUi(<Approval tool="edit_file" touches="src/settings.rs  +1 -1" risk="low" width={54} focused onAnswer={() => undefined} />, { ascii }).frame());
    assert.deepEqual(card(false), [
      '┌ Allow edit_file? ───────────────────── low risk ─┐',
      '│ src/settings.rs  +1 -1                           │',
      '│ [ Allow once ]  [ Always allow ]  [ Deny ]       │',
      '└──────────────────────────────────────────────────┘',
    ]);
    assert.deepEqual(card(true), [
      '+ Allow edit_file? --------------------- low risk -+',
      '| src/settings.rs  +1 -1                           |',
      '| [ Allow once ]  [ Always allow ]  [ Deny ]       |',
      '+--------------------------------------------------+',
    ]);
    assert.match(renderUi(<Approval tool="rm" touches="/" risk="high" width={54} focused={false} onAnswer={() => undefined} />).frame(), /high risk ─┐/);
  });

  it('answers with ← → then Enter, or y, a and n', async () => {
    const answers: Decision[] = [];
    const { stdin } = renderUi(<Approval tool="edit_file" touches="a.rs" risk="medium" width={54} focused onAnswer={(d) => answers.push(d)} />);
    await press(stdin, 'y', 'a', 'n', KEY.right, KEY.right, KEY.right, KEY.enter, KEY.left, KEY.space);
    assert.deepEqual(answers, ['once', 'always', 'deny', 'deny', 'always']);
  });
});

describe('plan', () => {
  it('counts what is done and marks each task', () => {
    assert.deepEqual(lines(renderUi(<Plan tasks={TASKS} width={30} />).frame()), ['Plan 1/5', '  ✓ Read the module', '  ● Rename it', '  ○ Run the tests', '  ✗ Publish', '  – Celebrate']);
    assert.deepEqual(lines(renderUi(<Plan tasks={TASKS} width={30} />, { ascii: true }).frame()), [
      'Plan 1/5',
      '  + Read the module',
      '  * Rename it',
      '  o Run the tests',
      '  x Publish',
      '  - Celebrate',
    ]);
  });
});

describe('diff', () => {
  it('shows the path and its counts, then the lines with their numbers and signs', () => {
    const expected = ['src/settings.rs  +1 -1', '12   pub struct Settings {', '13 -     pub theme: String,', '13 +     pub theme: Theme,', '14       pub language: String,'];
    for (const ascii of both) assert.deepEqual(lines(renderUi(<Diff diff={DIFF} width={40} />, { ascii }).frame()), expected);
    assert.equal(lines(renderUi(<Diff diff={DIFF} width={40} counts={false} />).frame())[0], 'src/settings.rs');
  });

  it('cuts a long line with an ellipsis', () => {
    assert.equal(lines(renderUi(<Diff diff={DIFF} width={20} />).frame())[2], '13 -     pub theme:…');
    assert.equal(lines(renderUi(<Diff diff={DIFF} width={20} />, { ascii: true }).frame())[2], '13 -     pub them...');
  });
});

describe('code block', () => {
  it('names its language above the numbered lines, and shows how many more there are', () => {
    const code = 'pub enum Theme {\n    System,\n    Dark,\n    Light,\n}';
    for (const ascii of both) {
      assert.deepEqual(lines(renderUi(<CodeBlock language="rust" code={code} width={40} maxLines={3} />, { ascii }).frame()), [
        'rust',
        '1  pub enum Theme {',
        '2      System,',
        '3      Dark,',
        `${ascii ? '...' : '…'} 2 more lines`,
      ]);
    }
  });

  it('ends its last line with the mark while the code arrives', () => {
    assert.equal(lines(renderUi(<CodeBlock language="rust" code={'pub enum Theme {\n    Light'} width={40} streaming />).frame())[2], '2      Light▍');
    assert.equal(lines(renderUi(<CodeBlock language="rust" code={'pub enum Theme {\n    Light'} width={40} streaming />, { ascii: true }).frame())[2], '2      Light_');
  });
});

describe('composer', () => {
  function Field({ busy = false, notice, onSubmit = () => undefined }: { busy?: boolean; notice?: string; onSubmit?: (v: string) => void }) {
    const [value, setValue] = useState('');
    return <Composer value={value} onChange={setValue} onSubmit={onSubmit} recall="the last message" placeholder="Write a message" notice={notice} busy={busy} focused width={30} />;
  }

  it('shows its prompt mark and its placeholder, or why it takes no text', () => {
    assert.equal(renderUi(<Composer value="" onChange={() => undefined} onSubmit={() => undefined} placeholder="Write a message" focused={false} width={30} />).frame(), '> Write a message');
    for (const ascii of both) {
      const frame = renderUi(<Field busy notice={`Waiting for your answer${ascii ? '...' : '…'}`} />, { ascii }).frame();
      assert.equal(frame, `> Waiting for your answer${ascii ? '...' : '…'}`);
    }
  });

  it('takes q, digits and ? as text, adds a line with Ctrl+J or Alt+Enter, and grows to five lines', async () => {
    const sent: string[] = [];
    const { frame, stdin } = renderUi(<Field onSubmit={(v) => sent.push(v)} />);
    await press(stdin, 'q', '1', '?', '\n', 'b', '\u001B\r', 'c');
    assert.deepEqual(lines(frame()), ['> q1?', '  b', '  c']);
    await press(stdin, '\n', 'd', '\n', 'e', '\n', 'f');
    assert.equal(lines(frame()).length, 5, 'five lines at most, the cursor in view');
    assert.equal(lines(frame()).at(-1), '  f');
    await press(stdin, KEY.enter);
    assert.deepEqual(sent, ['q1?\nb\nc\nd\ne\nf']);
    assert.equal(composerRows('a\nb\nc\nd\ne\nf\ng', 30), 5);
    assert.equal(composerRows('x'.repeat(30), 30), 2, 'a line wider than the field wraps');
  });

  it('brings back the last message with ↑ while it is empty, and takes no key while busy', async () => {
    const view = renderUi(<Field />);
    await press(view.stdin, KEY.up);
    assert.equal(lines(view.frame())[0], '> the last message');
    const busy = renderUi(<Field busy notice="" />);
    await press(busy.stdin, 'a', KEY.up);
    assert.equal(busy.frame().trimEnd(), '>');
  });

  it('keeps every key of a burst that arrives at once', async () => {
    const { frame, stdin } = renderUi(<Field />);
    stdin.write('h');
    stdin.write('e');
    stdin.write('y');
    await until(() => /^> hey/.test(frame()));
    assert.match(frame(), /^> hey/);
  });
});

describe('status line', () => {
  it("shows the model, the context used over its limit, and the agent's state", () => {
    const usage = { used: 12_400, limit: 200_000 };
    assert.equal(renderUi(<StatusLine model="demo-model" usage={usage} status="approval" />).frame(), 'demo-model · 12.4k / 200k (6%) · waiting for approval');
    assert.equal(renderUi(<StatusLine model="demo-model" usage={usage} status="writing" />, { ascii: true }).frame(), 'demo-model | 12.4k / 200k (6%) | writing...');
    assert.equal(renderUi(<StatusLine model="demo-model" usage={null} status="ready" />).frame(), 'demo-model · ready');
    assert.equal(renderUi(<StatusLine model="demo-model" usage={usage} status="tool" />, { language: 'fr' }).frame(), 'demo-model · 12,4k / 200k (6 %) · outil en cours…');
  });
});

describe('message', () => {
  const user: Turn = { id: 1, who: 'user', blocks: [{ kind: 'text', text: 'Rename the settings module and update its tests.', streaming: false }] };
  const assistant: Turn = {
    id: 2,
    who: 'assistant',
    blocks: [
      { kind: 'reasoning', id: 'r', text: 'The field is read in two places.', startedAt: 0, seconds: 4 },
      { kind: 'text', text: "I'll rename the module, then run the tests.", streaming: false },
      { kind: 'plan', tasks: TASKS.slice(0, 3) },
      { kind: 'tool', id: 'read', name: 'read_file', summary: 'src/settings.rs', state: 'done', seconds: 0.2 },
      { kind: 'text', text: 'It is an enum:\n```rust\npub enum Theme {\n    Dark', streaming: true },
    ],
  };

  it('puts who speaks on its own line and indents the turn by two columns', () => {
    assert.deepEqual(lines(renderUi(<Message turn={user} width={56} />).frame()), ['You', '  Rename the settings module and update its tests.']);
    for (const ascii of both) {
      assert.deepEqual(lines(renderUi(<Message turn={assistant} width={56} />, { ascii }).frame()), [
        'Assistant',
        `  ${ascii ? '>' : '▸'} Thought for 4 s`,
        "  I'll rename the module, then run the tests.",
        '  Plan 1/3',
        `    ${ascii ? '+' : '✓'} Read the module`,
        `    ${ascii ? '*' : '●'} Rename it`,
        `    ${ascii ? 'o' : '○'} Run the tests`,
        `  ${ascii ? '+' : '✓'} read_file  src/settings.rs                     0.2 s`,
        '  It is an enum:',
        '    rust',
        '    1  pub enum Theme {',
        `    2      Dark${ascii ? '_' : '▍'}`,
      ]);
    }
  });

  it('shows an approval that waits as its card, and its answer as a note once given', () => {
    const asking: Turn = { id: 2, who: 'assistant', blocks: [{ kind: 'tool', id: 'e', name: 'edit_file', summary: 'a.rs', state: 'waiting', approval: { touches: 'a.rs', risk: 'low', answer: null } }] };
    assert.match(renderUi(<Message turn={asking} width={56} pending="e" />).frame(), /┌ Allow edit_file\? ─/);
    const denied: Turn = { id: 2, who: 'assistant', blocks: [{ kind: 'tool', id: 'e', name: 'edit_file', summary: 'a.rs', state: 'cancelled', approval: { touches: 'a.rs', risk: 'low', answer: 'deny' } }] };
    assert.match(lines(renderUi(<Message turn={denied} width={56} />).frame())[1]!, /^ {2}– edit_file {2}a\.rs +denied$/);
  });
});

describe('conversation', () => {
  /** A conversation of `count` user turns, each two lines, and a way to add to it from the test. */
  function setup(count: number, ascii = false) {
    let push: (event: AgentEvent) => void = () => undefined;
    let start: Data = emptyConversation();
    for (let i = 1; i <= count; i++) start = applyEvent(start, { type: 'message', who: 'user', text: `message ${i}` }, 0);
    function Harness() {
      const [c, setC] = useState(start);
      push = (event) => setC((now) => applyEvent(now, event, 0));
      return <Conversation conversation={c} width={30} height={6} focused scrolling />;
    }
    const view = renderUi(<Harness />, { ascii });
    return { ...view, push: (event: AgentEvent) => push(event) };
  }

  it('follows the latest line', async () => {
    const { frame } = setup(5);
    await until(() => /message 5/.test(frame()));
    assert.deepEqual(lines(frame()), ['message 3', '', 'You', '  message 4', '', 'You', '  message 5'].slice(-6));
  });

  it('lets go when scrolled up, says when something new arrives, and comes back with End', async () => {
    for (const ascii of both) {
      const { frame, stdin, push } = setup(5, ascii);
      // The content is measured after the first frame: only then does the conversation follow the latest line.
      await until(() => /message 5/.test(frame()));
      await press(stdin, KEY.pageUp);
      await until(() => /message 3/.test(frame()) && !/message 5/.test(frame()));
      assert.match(frame(), /message 3/);
      assert.doesNotMatch(frame(), /message 5/);
      assert.doesNotMatch(frame(), /new/);
      push({ type: 'message', who: 'user', text: 'message 6' });
      await until(() => (ascii ? / v new$/ : / ↓ new$/).test(lines(frame()).at(-1) ?? ''));
      assert.doesNotMatch(frame(), /message 6/, 'it stays where the reader is');
      assert.match(lines(frame()).at(-1)!, ascii ? / v new$/ : / ↓ new$/);
      await press(stdin, KEY.end);
      await until(() => /message 6/.test(frame()) && !/new/.test(frame()));
      assert.match(frame(), /message 6/);
      assert.doesNotMatch(frame(), /new/);
      cleanup();
    }
  });

  it('chooses among the blocks that fold with ↑↓ and folds them with Enter', async () => {
    let start = emptyConversation();
    const events: AgentEvent[] = [
      { type: 'message', who: 'assistant', text: '' },
      { type: 'reasoning', text: 'Hm.' },
      { type: 'reasoning-end' },
      { type: 'tool-start', id: 't', name: 'run_tests', summary: 'cargo test' },
      { type: 'tool-end', id: 't', state: 'done', result: { kind: 'text', text: 'ok' }, seconds: 1 },
      { type: 'done' },
    ];
    for (const e of events) start = applyEvent(start, e, 1000);
    function Harness() {
      const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
      const toggle = (key: string) => setOpen((now) => (now.has(key) ? new Set([...now].filter((k) => k !== key)) : new Set([...now, key])));
      return <Conversation conversation={start} width={40} height={10} focused open={open} onToggle={toggle} />;
    }
    const { frame, stdin } = renderUi(<Harness />);
    await until(() => /run_tests/.test(frame()));
    await press(stdin, KEY.enter);
    await until(() => /run_tests {2}cargo test[\s\S]*\n {6}ok/.test(frame()));
    assert.match(frame(), /run_tests {2}cargo test[\s\S]*\n {6}ok/, 'the last block is chosen first');
    await press(stdin, KEY.up, KEY.space);
    await until(() => /▾ Thought for 0 s\n {4}Hm\./.test(frame().replace(/ +\n/g, '\n')));
    assert.match(frame().replace(/ +\n/g, '\n'), /▾ Thought for 0 s\n {4}Hm\./);
  });
});
