// The eleven components of the Agent page, alone: how each is drawn, with Unicode and with ASCII symbols, and how
// those that take keys answer them.

import { afterEach, describe, expect, test } from 'bun:test';
import { useState } from 'react';
import { Approval } from '../src/agent/components/approval.tsx';
import { CodeBlock } from '../src/agent/components/code-block.tsx';
import { Composer, composerRows } from '../src/agent/components/composer.tsx';
import { Conversation } from '../src/agent/components/conversation.tsx';
import { Diff } from '../src/agent/components/diff.tsx';
import { Message } from '../src/agent/components/message.tsx';
import { Plan } from '../src/agent/components/plan.tsx';
import { Reasoning } from '../src/agent/components/reasoning.tsx';
import { StatusLine } from '../src/agent/components/status-line.tsx';
import { StreamingText } from '../src/agent/components/streaming-text.tsx';
import { ToolCall } from '../src/agent/components/tool-call.tsx';
import { applyEvent, emptyConversation, type AgentEvent, type Conversation as Data, type Decision, type DiffData, type Task, type Turn } from '../src/agent/events.ts';
import { cleanup, KEY, renderUi } from './helpers.tsx';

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
  test('ends with ▍ (ASCII _) while it arrives, and with nothing once it has', async () => {
    expect((await renderUi(<StreamingText text="I'll rename" streaming />)).frame()).toBe("I'll rename▍");
    expect((await renderUi(<StreamingText text="I'll rename" streaming />, { ascii: true })).frame()).toBe("I'll rename_");
    expect((await renderUi(<StreamingText text="I'll rename the module." />)).frame()).toBe("I'll rename the module.");
  });

  test('breaks its lines at spaces in its width, the mark with the last word', async () => {
    expect((await renderUi(<StreamingText text="It reads settings.toml first" streaming width={20} />)).lines()).toEqual(['It reads', 'settings.toml first▍']);
  });
});

describe('reasoning', () => {
  test('says how long the model has thought while it thinks, with the thought so far', async () => {
    for (const ascii of both) {
      const ellipsis = ascii ? '...' : '…';
      expect((await renderUi(<Reasoning text="Hm." seconds={null} elapsed={3} width={30} />, { ascii })).lines()).toEqual([`Thinking${ellipsis} 3 s`, '  Hm.']);
    }
  });

  test('then folds, and unfolds to its text', async () => {
    expect((await renderUi(<Reasoning text="Hm." seconds={4} width={30} />)).frame()).toBe('▸ Thought for 4 s');
    expect((await renderUi(<Reasoning text="Hm." seconds={4} width={30} />, { ascii: true })).frame()).toBe('> Thought for 4 s');
    expect((await renderUi(<Reasoning text="Hm." seconds={4} open width={30} />)).lines()).toEqual(['▾ Thought for 4 s', '  Hm.']);
    expect((await renderUi(<Reasoning text="Hm." seconds={4} open width={30} />, { ascii: true })).lines()).toEqual(['v Thought for 4 s', '  Hm.']);
  });
});

describe('tool call', () => {
  test('is one line: mark, name, summary, and the duration on the right', async () => {
    for (const ascii of both) {
      const line = (await renderUi(<ToolCall name="read_file" summary="src/settings.rs" state="done" seconds={0.2} width={54} />, { ascii })).frame();
      expect(line).toBe(`${ascii ? '+' : '✓'} read_file  src/settings.rs${' '.repeat(21)}0.2 s`);
    }
  });

  test('shows the counts of its diff and the answer its approval got', async () => {
    const line = async (ascii: boolean) =>
      (
        await renderUi(<ToolCall name="edit_file" summary="src/settings.rs" state="done" seconds={0.1} answer="once" result={{ kind: 'diff', diff: DIFF }} width={88} />, {
          ascii,
          columns: 90,
        })
      ).frame();
    expect(await line(false)).toMatch(/^✓ edit_file {2}src\/settings\.rs {2}\+1 -1 +allowed once · 0\.1 s$/);
    expect(await line(true)).toMatch(/^\+ edit_file {2}src\/settings\.rs {2}\+1 -1 +allowed once \| 0\.1 s$/);
    expect([...(await line(false))].length).toBe(88);
  });

  test('marks each state, and is cut at the right edge with an ellipsis', async () => {
    const marks = async (ascii: boolean) => {
      const out: string[] = [];
      for (const state of ['waiting', 'running', 'done', 'failed', 'cancelled'] as const) {
        out.push((await renderUi(<ToolCall name="t" summary="s" state={state} width={20} />, { ascii })).frame()[0]!);
        await cleanup();
      }
      return out;
    };
    expect(await marks(false)).toEqual(['○', '●', '✓', '✗', '–']);
    expect(await marks(true)).toEqual(['o', '*', '+', 'x', '-']);
    const long = 'a/very/long/path/that/does/not/fit/in/the/line.rs';
    expect((await renderUi(<ToolCall name="read_file" summary={long} state="done" seconds={0.2} width={40} />)).frame()).toBe('✓ read_file  a/very/long/path/tha… 0.2 s');
    expect((await renderUi(<ToolCall name="read_file" summary={long} state="done" seconds={0.2} width={40} />, { ascii: true })).frame()).toBe('+ read_file  a/very/long/path/t... 0.2 s');
  });

  test('unfolded, shows its arguments and its result, twelve lines at most', async () => {
    const result = Array.from({ length: 20 }, (_, i) => `line ${i + 1}`).join('\n');
    for (const ascii of both) {
      const shown = (
        await renderUi(<ToolCall name="run_tests" summary="cargo test" args="cargo test --all" state="done" seconds={3.4} result={{ kind: 'text', text: result }} open width={40} />, {
          ascii,
          rows: 20,
        })
      ).lines();
      expect(shown[1]).toBe('    cargo test --all');
      expect(shown[2]).toBe('    line 1');
      expect(shown[13]).toBe('    line 12');
      expect(shown[14]).toBe(`    ${ascii ? '...' : '…'} 8 more lines`);
      expect(shown.length).toBe(15);
    }
  });
});

describe('approval', () => {
  test('is a card with the tool, what it touches, the risk and three choices', async () => {
    const card = async (ascii: boolean) =>
      (await renderUi(<Approval tool="edit_file" touches="src/settings.rs  +1 -1" risk="low" width={54} focused onAnswer={() => undefined} />, { ascii })).lines();
    expect(await card(false)).toEqual([
      '┌ Allow edit_file? ───────────────────── low risk ─┐',
      '│ src/settings.rs  +1 -1                           │',
      '│ [ Allow once ]  [ Always allow ]  [ Deny ]       │',
      '└──────────────────────────────────────────────────┘',
    ]);
    expect(await card(true)).toEqual([
      '+ Allow edit_file? --------------------- low risk -+',
      '| src/settings.rs  +1 -1                           |',
      '| [ Allow once ]  [ Always allow ]  [ Deny ]       |',
      '+--------------------------------------------------+',
    ]);
    expect((await renderUi(<Approval tool="rm" touches="/" risk="high" width={54} focused={false} onAnswer={() => undefined} />)).frame()).toMatch(/high risk ─┐/);
  });

  test('answers with ← → then Enter, or y, a and n, and with a click', async () => {
    const answers: Decision[] = [];
    const view = await renderUi(<Approval tool="edit_file" touches="a.rs" risk="medium" width={54} focused onAnswer={(d) => answers.push(d)} />);
    await view.press('y', 'a', 'n', KEY.right, KEY.right, KEY.right, KEY.enter, KEY.left, KEY.space);
    expect(answers).toEqual(['once', 'always', 'deny', 'deny', 'always']);
    // [ Deny ] starts at column 36 of the card's third line.
    await view.click(38, 2);
    expect(answers.at(-1)).toBe('deny');
  });

  test('takes no key without the focus', async () => {
    const answers: Decision[] = [];
    const view = await renderUi(<Approval tool="edit_file" touches="a.rs" risk="low" width={54} focused={false} onAnswer={(d) => answers.push(d)} />);
    await view.press('y', KEY.enter);
    expect(answers).toEqual([]);
  });
});

describe('plan', () => {
  test('counts what is done and marks each task', async () => {
    expect((await renderUi(<Plan tasks={TASKS} width={30} />)).lines()).toEqual(['Plan 1/5', '  ✓ Read the module', '  ● Rename it', '  ○ Run the tests', '  ✗ Publish', '  – Celebrate']);
    expect((await renderUi(<Plan tasks={TASKS} width={30} />, { ascii: true })).lines()).toEqual([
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
  test('shows the path and its counts, then the lines with their numbers and signs', async () => {
    const expected = ['src/settings.rs  +1 -1', '12   pub struct Settings {', '13 -     pub theme: String,', '13 +     pub theme: Theme,', '14       pub language: String,'];
    for (const ascii of both) expect((await renderUi(<Diff diff={DIFF} width={40} />, { ascii })).lines()).toEqual(expected);
    expect((await renderUi(<Diff diff={DIFF} width={40} counts={false} />)).lines()[0]).toBe('src/settings.rs');
  });

  test('cuts a long line with an ellipsis', async () => {
    expect((await renderUi(<Diff diff={DIFF} width={20} />)).lines()[2]).toBe('13 -     pub theme:…');
    expect((await renderUi(<Diff diff={DIFF} width={20} />, { ascii: true })).lines()[2]).toBe('13 -     pub them...');
  });
});

describe('code block', () => {
  test('names its language above the numbered lines, and shows how many more there are', async () => {
    const code = 'pub enum Theme {\n    System,\n    Dark,\n    Light,\n}';
    for (const ascii of both) {
      expect((await renderUi(<CodeBlock language="rust" code={code} width={40} maxLines={3} />, { ascii })).lines()).toEqual([
        'rust',
        '1  pub enum Theme {',
        '2      System,',
        '3      Dark,',
        `${ascii ? '...' : '…'} 2 more lines`,
      ]);
    }
  });

  test('ends its last line with the mark while the code arrives', async () => {
    expect((await renderUi(<CodeBlock language="rust" code={'pub enum Theme {\n    Light'} width={40} streaming />)).lines()[2]).toBe('2      Light▍');
    expect((await renderUi(<CodeBlock language="rust" code={'pub enum Theme {\n    Light'} width={40} streaming />, { ascii: true })).lines()[2]).toBe('2      Light_');
  });
});

describe('composer', () => {
  function Field({ busy = false, notice, onSubmit = () => undefined }: { busy?: boolean; notice?: string; onSubmit?: (v: string) => void }) {
    const [value, setValue] = useState('');
    return <Composer value={value} onChange={setValue} onSubmit={onSubmit} recall="the last message" placeholder="Write a message" notice={notice} busy={busy} focused width={30} />;
  }

  test('shows its prompt mark and its placeholder, or why it takes no text', async () => {
    const idle = await renderUi(<Composer value="" onChange={() => undefined} onSubmit={() => undefined} placeholder="Write a message" focused={false} width={30} />);
    expect(idle.frame()).toBe('> Write a message');
    // With the focus, the cursor stands before the placeholder.
    expect((await renderUi(<Field />)).frame()).toBe('>  Write a message');
    for (const ascii of both) {
      const frame = (await renderUi(<Field busy notice={`Waiting for your answer${ascii ? '...' : '…'}`} />, { ascii })).frame();
      expect(frame).toBe(`> Waiting for your answer${ascii ? '...' : '…'}`);
    }
  });

  test('takes q, digits and ? as text, adds a line with Ctrl+J or Alt+Enter, and grows to five lines', async () => {
    const sent: string[] = [];
    const view = await renderUi(<Field onSubmit={(v) => sent.push(v)} />);
    await view.press('q', '1', '?', '\n', 'b', '\u001B\r', 'c');
    expect(view.lines()).toEqual(['> q1?', '  b', '  c']);
    await view.press('\n', 'd', '\n', 'e', '\n', 'f');
    // Five lines at most, the cursor in view.
    expect(view.lines().length).toBe(5);
    expect(view.lines().at(-1)).toBe('  f');
    await view.press(KEY.enter);
    expect(sent).toEqual(['q1?\nb\nc\nd\ne\nf']);
    expect(composerRows('a\nb\nc\nd\ne\nf\ng', 30)).toBe(5);
    // A line wider than the field wraps.
    expect(composerRows('x'.repeat(30), 30)).toBe(2);
  });

  test('moves its cursor, erases, and takes a paste whole', async () => {
    const view = await renderUi(<Field />);
    await view.press('a', 'c', KEY.left, 'b', KEY.home, KEY.delete, KEY.end, KEY.backspace);
    expect(view.frame()).toBe('> b');
    await view.run(() => {
      view.setup.renderer.stdin.emit('data', Buffer.from('\u001B[200~one\r\ntwo\u001B[201~'));
    });
    expect(view.lines()).toEqual(['> bone', '  two']);
  });

  test('brings back the last message with ↑ while it is empty, and takes no key while busy', async () => {
    const view = await renderUi(<Field />);
    await view.press(KEY.up);
    expect(view.lines()[0]).toBe('> the last message');
    const busy = await renderUi(<Field busy notice="" />);
    await busy.press('a', KEY.up);
    expect(busy.frame()).toBe('>');
  });

  test('keeps every key of a burst that arrives at once', async () => {
    const view = await renderUi(<Field />);
    await view.run(() => {
      view.setup.renderer.stdin.emit('data', Buffer.from('hey'));
    });
    expect(view.frame()).toBe('> hey');
  });
});

describe('status line', () => {
  test("shows the model, the context used over its limit, and the agent's state", async () => {
    const usage = { used: 12_400, limit: 200_000 };
    expect((await renderUi(<StatusLine model="demo-model" usage={usage} status="approval" />)).frame()).toBe('demo-model · 12.4k / 200k (6%) · waiting for approval');
    expect((await renderUi(<StatusLine model="demo-model" usage={usage} status="writing" />, { ascii: true })).frame()).toBe('demo-model | 12.4k / 200k (6%) | writing...');
    expect((await renderUi(<StatusLine model="demo-model" usage={null} status="ready" />)).frame()).toBe('demo-model · ready');
    expect((await renderUi(<StatusLine model="demo-model" usage={usage} status="tool" />, { language: 'fr' })).frame()).toBe('demo-model · 12,4k / 200k (6 %) · outil en cours…');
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

  test('puts who speaks on its own line and indents the turn by two columns', async () => {
    expect((await renderUi(<Message turn={user} width={56} />)).lines()).toEqual(['You', '  Rename the settings module and update its tests.']);
    for (const ascii of both) {
      expect((await renderUi(<Message turn={assistant} width={56} />, { ascii, rows: 16 })).lines()).toEqual([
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

  test('shows an approval that waits as its card, and its answer as a note once given', async () => {
    const asking: Turn = { id: 2, who: 'assistant', blocks: [{ kind: 'tool', id: 'e', name: 'edit_file', summary: 'a.rs', state: 'waiting', approval: { touches: 'a.rs', risk: 'low', answer: null } }] };
    expect((await renderUi(<Message turn={asking} width={56} pending="e" />)).frame()).toMatch(/┌ Allow edit_file\? ─/);
    const denied: Turn = { id: 2, who: 'assistant', blocks: [{ kind: 'tool', id: 'e', name: 'edit_file', summary: 'a.rs', state: 'cancelled', approval: { touches: 'a.rs', risk: 'low', answer: 'deny' } }] };
    expect((await renderUi(<Message turn={denied} width={56} />)).lines()[1]).toMatch(/^ {2}– edit_file {2}a\.rs +denied$/);
  });

  test('ends a stopped turn with a note, and a failed one with its message', async () => {
    const stopped: Turn = { id: 2, who: 'assistant', blocks: [{ kind: 'note', note: 'stopped' }] };
    expect((await renderUi(<Message turn={stopped} width={56} />)).lines()).toEqual(['Assistant', '  Stopped.']);
    const failed: Turn = { id: 2, who: 'assistant', blocks: [{ kind: 'note', note: 'error', message: 'network down' }] };
    expect((await renderUi(<Message turn={failed} width={56} />, { language: 'fr' })).lines()).toEqual(['Assistant', '  Erreur : network down']);
  });
});

describe('conversation', () => {
  /** A conversation of `count` user turns, each two lines, and a way to add to it from the test. */
  async function setup(count: number, ascii = false) {
    let push: (event: AgentEvent) => void = () => undefined;
    let start: Data = emptyConversation();
    for (let i = 1; i <= count; i++) start = applyEvent(start, { type: 'message', who: 'user', text: `message ${i}` }, 0);
    function Harness() {
      const [c, setC] = useState(start);
      push = (event) => setC((now) => applyEvent(now, event, 0));
      return <Conversation conversation={c} width={30} height={6} focused scrolling />;
    }
    const view = await renderUi(<Harness />, { ascii });
    return { ...view, push: (event: AgentEvent) => view.run(() => push(event)) };
  }

  test('follows the latest line', async () => {
    const view = await setup(5);
    expect(view.lines()).toEqual(['', 'You', '  message 4', '', 'You', '  message 5']);
    await view.push({ type: 'message', who: 'user', text: 'message 6' });
    expect(view.lines().slice(-2)).toEqual(['You', '  message 6']);
  });

  test('lets go when scrolled up, says when something new arrives, and comes back with End', async () => {
    for (const ascii of both) {
      const view = await setup(5, ascii);
      await view.press(KEY.pageUp);
      expect(view.frame()).toMatch(/message 3/);
      expect(view.frame()).not.toMatch(/message 5/);
      expect(view.frame()).not.toMatch(/new/);
      await view.push({ type: 'message', who: 'user', text: 'message 6' });
      // It stays where the reader is.
      expect(view.frame()).not.toMatch(/message 6/);
      expect(view.lines().at(-1)).toMatch(ascii ? / v new$/ : / ↓ new$/);
      await view.press(KEY.end);
      expect(view.frame()).toMatch(/message 6/);
      expect(view.frame()).not.toMatch(/new/);
      await view.push({ type: 'message', who: 'user', text: 'message 7' });
      expect(view.frame()).toMatch(/message 7/);
    }
  });

  test('chooses among the blocks that fold with ↑↓ and folds them with Enter', async () => {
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
    const view = await renderUi(<Harness />);
    await view.press(KEY.enter);
    // The last block is chosen first.
    expect(view.frame()).toMatch(/run_tests {2}cargo test[\s\S]*\n {6}ok/);
    await view.press(KEY.up, KEY.space);
    expect(view.frame()).toMatch(/▾ Thought for 0 s\n {4}Hm\./);
  });
});
