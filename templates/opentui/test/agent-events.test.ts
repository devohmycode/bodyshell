// The Agent page's events, each through the pure function that applies it: no clock, no terminal. Then the demo's
// script on a clock moved by hand, and how the components write durations, counts and code.

import { ManualClock } from '@opentui/core/testing';
import { describe, expect, test } from 'bun:test';
import { FIRST, play, SECOND } from '../src/agent/demo.ts';
import { applyEvent, diffCounts, emptyConversation, isBusy, type AgentEvent, type AnswerEvent, type Block, type Conversation } from '../src/agent/events.ts';
import { formatSeconds, formatTokens, splitFences } from '../src/agent/lines.ts';
import { translator } from '../src/i18n/index.ts';

/** Events applied one after the other, each at the time given before it (milliseconds). */
function feed(...steps: [number, AgentEvent | AnswerEvent][]): Conversation {
  return steps.reduce((c, [at, event]) => applyEvent(c, event, at), emptyConversation());
}

const started: [number, AgentEvent][] = [
  [0, { type: 'message', who: 'user', text: 'Rename the module.' }],
  [100, { type: 'message', who: 'assistant', text: '' }],
];
const lastBlocks = (c: Conversation): readonly Block[] => c.turns.at(-1)!.blocks;

describe('the events', () => {
  test('message: a turn starts, and the agent thinks', () => {
    const c = feed(...started);
    expect(c.turns.length).toBe(2);
    expect(c.turns[0]).toEqual({ id: 1, who: 'user', blocks: [{ kind: 'text', text: 'Rename the module.', streaming: false }] });
    expect(c.turns[1]).toEqual({ id: 2, who: 'assistant', blocks: [] });
    expect(c.status).toBe('thinking');
    expect(isBusy(c)).toBe(true);
  });

  test('reasoning grows, then reasoning end folds it with how long it took', () => {
    const c = feed(...started, [1000, { type: 'reasoning', text: 'The field is read ' }], [1500, { type: 'reasoning', text: 'in two places.' }]);
    expect(lastBlocks(c)).toEqual([{ kind: 'reasoning', id: 'reasoning-0', text: 'The field is read in two places.', startedAt: 1000, seconds: null }]);
    const ended = applyEvent(c, { type: 'reasoning-end' }, 5200);
    expect((lastBlocks(ended)[0] as { seconds: number }).seconds).toBe(4);
  });

  test('text: the answer grows while it streams, and a new block starts after anything else', () => {
    let c = feed(...started, [200, { type: 'text', piece: 'I will ' }], [300, { type: 'text', piece: 'rename it.' }]);
    expect(lastBlocks(c)).toEqual([{ kind: 'text', text: 'I will rename it.', streaming: true }]);
    expect(c.status).toBe('writing');
    c = applyEvent(c, { type: 'tool-start', id: 't', name: 'read_file', summary: 'a.rs' }, 400);
    c = applyEvent(c, { type: 'text', piece: 'Done.' }, 500);
    const blocks = lastBlocks(c);
    expect(blocks.length).toBe(3);
    expect(blocks[0]).toEqual({ kind: 'text', text: 'I will rename it.', streaming: false });
    expect(blocks[2]).toEqual({ kind: 'text', text: 'Done.', streaming: true });
  });

  test('plan: the plan is replaced where it stands', () => {
    let c = feed(...started, [200, { type: 'plan', tasks: [{ title: 'Read', state: 'running' }] }], [300, { type: 'text', piece: 'Reading.' }]);
    c = applyEvent(c, { type: 'plan', tasks: [{ title: 'Read', state: 'done' }, { title: 'Write', state: 'running' }] }, 400);
    const blocks = lastBlocks(c);
    expect(blocks.length).toBe(2);
    expect(blocks[0]).toEqual({ kind: 'plan', tasks: [{ title: 'Read', state: 'done' }, { title: 'Write', state: 'running' }] });
  });

  test('tool start, then tool end: the call appears running and takes its final state and result', () => {
    let c = feed(...started, [200, { type: 'tool-start', id: 't1', name: 'run_tests', summary: 'cargo test', args: 'cargo test --all' }]);
    expect(c.status).toBe('tool');
    expect(lastBlocks(c)).toEqual([{ kind: 'tool', id: 't1', name: 'run_tests', summary: 'cargo test', state: 'running', args: 'cargo test --all' }]);
    c = applyEvent(c, { type: 'tool-end', id: 't1', state: 'failed', result: { kind: 'text', text: '1 failed' }, seconds: 3.4 }, 3600);
    expect(lastBlocks(c)[0]).toEqual({
      kind: 'tool',
      id: 't1',
      name: 'run_tests',
      summary: 'cargo test',
      state: 'failed',
      args: 'cargo test --all',
      seconds: 3.4,
      result: { kind: 'text', text: '1 failed' },
    });
  });

  test('approval: the agent waits for an answer, which shrinks to a note on the tool line', () => {
    let c = feed(...started, [200, { type: 'approval', id: 'e', tool: 'edit_file', touches: 'src/a.rs  +2 -2', risk: 'low' }]);
    expect(c.status).toBe('approval');
    expect(c.pending).toBe('e');
    expect(lastBlocks(c)).toEqual([
      { kind: 'tool', id: 'e', name: 'edit_file', summary: 'src/a.rs  +2 -2', state: 'waiting', approval: { touches: 'src/a.rs  +2 -2', risk: 'low', answer: null } },
    ]);
    c = applyEvent(c, { type: 'answer', id: 'e', decision: 'once' }, 300);
    expect(c.pending).toBeNull();
    c = applyEvent(c, { type: 'tool-start', id: 'e', name: 'edit_file', summary: 'src/a.rs' }, 400);
    const tool = lastBlocks(c)[0] as Extract<Block, { kind: 'tool' }>;
    // The call takes the approval's place.
    expect(lastBlocks(c).length).toBe(1);
    expect(tool.state).toBe('running');
    expect(tool.summary).toBe('src/a.rs');
    expect(tool.approval?.answer).toBe('once');
  });

  test('usage: the context meter moves', () => {
    expect(feed(...started, [200, { type: 'usage', used: 12_400, limit: 200_000 }]).usage).toEqual({ used: 12_400, limit: 200_000 });
  });

  test('done: the turn ends, nothing streams, and the composer takes text again', () => {
    const c = feed(...started, [200, { type: 'reasoning', text: 'Hm.' }], [300, { type: 'text', piece: 'Yes.' }], [400, { type: 'done' }]);
    expect(c.status).toBe('ready');
    expect(isBusy(c)).toBe(false);
    expect(lastBlocks(c).at(-1)).toEqual({ kind: 'text', text: 'Yes.', streaming: false });
  });

  test('stopped: what runs is cancelled, the approval waits no more, and a note closes the turn', () => {
    const c = feed(
      ...started,
      [200, { type: 'plan', tasks: [{ title: 'Edit', state: 'running' }, { title: 'Test', state: 'waiting' }] }],
      [300, { type: 'approval', id: 'e', tool: 'edit_file', touches: 'a.rs', risk: 'high' }],
      [400, { type: 'stopped' }],
    );
    expect(c.status).toBe('stopped');
    expect(c.pending).toBeNull();
    const [plan, tool, note] = lastBlocks(c);
    expect(plan).toEqual({ kind: 'plan', tasks: [{ title: 'Edit', state: 'cancelled' }, { title: 'Test', state: 'waiting' }] });
    expect((tool as { state: string }).state).toBe('cancelled');
    expect(note).toEqual({ kind: 'note', note: 'stopped' });
  });

  test('error: the running call fails and the message closes the turn', () => {
    const c = feed(...started, [200, { type: 'tool-start', id: 't', name: 'fetch', summary: 'url' }], [300, { type: 'error', message: 'network down' }]);
    expect(c.status).toBe('error');
    expect((lastBlocks(c)[0] as { state: string }).state).toBe('failed');
    expect(lastBlocks(c)[1]).toEqual({ kind: 'note', note: 'error', message: 'network down' });
    expect(isBusy(c)).toBe(false);
  });

  test('every event moves the version on, which the conversation reads to show that something is new', () => {
    expect(feed(...started, [200, { type: 'usage', used: 1, limit: 2 }]).version).toBe(3);
  });
});

describe('the demo', () => {
  test('plays its script on the clock, waits at the approval, and goes on once answered', () => {
    const clock = new ManualClock();
    const got: AgentEvent[] = [];
    const run = play(FIRST, clock, (e) => got.push(e));
    clock.advance(20_000);
    // It waits for the answer.
    expect(got.at(-1)?.type).toBe('approval');
    const before = got.length;
    run.answer('edit', 'once');
    clock.advance(20_000);
    expect(got.length).toBeGreaterThan(before);
    expect(got.at(-1)?.type).toBe('done');
    expect(clock.pendingTimerCount).toBe(0);
  });

  test('Deny plays the steps that cancel the call and close the turn', () => {
    const clock = new ManualClock();
    const got: AgentEvent[] = [];
    const run = play(FIRST, clock, (e) => got.push(e));
    clock.advance(20_000);
    got.length = 0;
    run.answer('edit', 'deny');
    clock.advance(20_000);
    expect(got.map((e) => e.type)).toEqual(['tool-end', 'plan', 'done']);
    expect(got[0]).toEqual({ type: 'tool-end', id: 'edit', state: 'cancelled', seconds: 0 });
  });

  test('stop drops what is left', () => {
    const clock = new ManualClock();
    const got: AgentEvent[] = [];
    const run = play(SECOND, clock, (e) => got.push(e));
    clock.advance(500);
    run.stop();
    const count = got.length;
    clock.advance(20_000);
    expect(got.length).toBe(count);
    expect(clock.pendingTimerCount).toBe(0);
  });
});

describe('what the components write', () => {
  test('counts of a diff as +2 -1', () => {
    const lines = [
      { kind: 'add', number: 1, text: '' },
      { kind: 'add', number: 2, text: '' },
      { kind: 'remove', number: 1, text: '' },
    ] as const;
    expect(diffCounts({ path: 'a', lines }).text).toBe('+2 -1');
  });

  test('durations and token counts, in each language', () => {
    const en = translator('en');
    expect(formatSeconds(en, 'en', 0.2)).toBe('0.2 s');
    expect(formatSeconds(en, 'en', 12.4)).toBe('12 s');
    expect(formatSeconds(translator('fr'), 'fr', 3.4)).toBe('3,4 s');
    expect(formatTokens('en', 12_400)).toBe('12.4k');
    expect(formatTokens('en', 200_000)).toBe('200k');
    expect(formatTokens('fr', 12_400)).toBe('12,4k');
    expect(formatTokens('en', 950)).toBe('950');
  });

  test('the code of an answer, between ``` fences, open while it still arrives', () => {
    expect(splitFences('It is an enum:\n```rust\npub enum Theme {\n    Dark,\n}\n```\nThat is all.')).toEqual([
      { kind: 'text', text: 'It is an enum:' },
      { kind: 'code', language: 'rust', text: 'pub enum Theme {\n    Dark,\n}', closed: true },
      { kind: 'text', text: 'That is all.' },
    ]);
    expect(splitFences('See:\n```ts\nconst a = 1')).toEqual([
      { kind: 'text', text: 'See:' },
      { kind: 'code', language: 'ts', text: 'const a = 1', closed: false },
    ]);
  });
});
