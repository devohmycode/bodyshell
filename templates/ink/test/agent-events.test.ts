// The Agent page's events, each through the pure function that applies it: no clock, no terminal.

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ManualClock } from '../src/agent/clock.js';
import { FIRST, play, SECOND } from '../src/agent/demo.js';
import { applyEvent, diffCounts, emptyConversation, isBusy, type AgentEvent, type AnswerEvent, type Block, type Conversation } from '../src/agent/events.js';
import { formatSeconds, formatTokens, splitFences } from '../src/agent/lines.js';
import { translator } from '../src/i18n/index.js';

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
  it('message: a turn starts, and the agent thinks', () => {
    const c = feed(...started);
    assert.equal(c.turns.length, 2);
    assert.deepEqual(c.turns[0], { id: 1, who: 'user', blocks: [{ kind: 'text', text: 'Rename the module.', streaming: false }] });
    assert.deepEqual(c.turns[1], { id: 2, who: 'assistant', blocks: [] });
    assert.equal(c.status, 'thinking');
    assert.ok(isBusy(c));
  });

  it('reasoning grows, then reasoning end folds it with how long it took', () => {
    const c = feed(...started, [1000, { type: 'reasoning', text: 'The field is read ' }], [1500, { type: 'reasoning', text: 'in two places.' }]);
    assert.deepEqual(lastBlocks(c), [{ kind: 'reasoning', id: 'reasoning-0', text: 'The field is read in two places.', startedAt: 1000, seconds: null }]);
    const ended = applyEvent(c, { type: 'reasoning-end' }, 5200);
    assert.equal((lastBlocks(ended)[0] as { seconds: number }).seconds, 4);
  });

  it('text: the answer grows while it streams, and a new block starts after anything else', () => {
    let c = feed(...started, [200, { type: 'text', piece: 'I will ' }], [300, { type: 'text', piece: 'rename it.' }]);
    assert.deepEqual(lastBlocks(c), [{ kind: 'text', text: 'I will rename it.', streaming: true }]);
    assert.equal(c.status, 'writing');
    c = applyEvent(c, { type: 'tool-start', id: 't', name: 'read_file', summary: 'a.rs' }, 400);
    c = applyEvent(c, { type: 'text', piece: 'Done.' }, 500);
    const blocks = lastBlocks(c);
    assert.equal(blocks.length, 3);
    assert.deepEqual(blocks[0], { kind: 'text', text: 'I will rename it.', streaming: false });
    assert.deepEqual(blocks[2], { kind: 'text', text: 'Done.', streaming: true });
  });

  it('plan: the plan is replaced where it stands', () => {
    let c = feed(...started, [200, { type: 'plan', tasks: [{ title: 'Read', state: 'running' }] }], [300, { type: 'text', piece: 'Reading.' }]);
    c = applyEvent(c, { type: 'plan', tasks: [{ title: 'Read', state: 'done' }, { title: 'Write', state: 'running' }] }, 400);
    const blocks = lastBlocks(c);
    assert.equal(blocks.length, 2);
    assert.deepEqual(blocks[0], { kind: 'plan', tasks: [{ title: 'Read', state: 'done' }, { title: 'Write', state: 'running' }] });
  });

  it('tool start, then tool end: the call appears running and takes its final state and result', () => {
    let c = feed(...started, [200, { type: 'tool-start', id: 't1', name: 'run_tests', summary: 'cargo test', args: 'cargo test --all' }]);
    assert.equal(c.status, 'tool');
    assert.deepEqual(lastBlocks(c), [{ kind: 'tool', id: 't1', name: 'run_tests', summary: 'cargo test', state: 'running', args: 'cargo test --all' }]);
    c = applyEvent(c, { type: 'tool-end', id: 't1', state: 'failed', result: { kind: 'text', text: '1 failed' }, seconds: 3.4 }, 3600);
    assert.deepEqual(lastBlocks(c)[0], {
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

  it('approval: the agent waits for an answer, which shrinks to a note on the tool line', () => {
    let c = feed(...started, [200, { type: 'approval', id: 'e', tool: 'edit_file', touches: 'src/a.rs  +2 -2', risk: 'low' }]);
    assert.equal(c.status, 'approval');
    assert.equal(c.pending, 'e');
    assert.deepEqual(lastBlocks(c), [
      { kind: 'tool', id: 'e', name: 'edit_file', summary: 'src/a.rs  +2 -2', state: 'waiting', approval: { touches: 'src/a.rs  +2 -2', risk: 'low', answer: null } },
    ]);
    c = applyEvent(c, { type: 'answer', id: 'e', decision: 'once' }, 300);
    assert.equal(c.pending, null);
    c = applyEvent(c, { type: 'tool-start', id: 'e', name: 'edit_file', summary: 'src/a.rs' }, 400);
    const tool = lastBlocks(c)[0] as Extract<Block, { kind: 'tool' }>;
    assert.equal(lastBlocks(c).length, 1, 'the call takes the approval’s place');
    assert.equal(tool.state, 'running');
    assert.equal(tool.summary, 'src/a.rs');
    assert.equal(tool.approval?.answer, 'once');
  });

  it('usage: the context meter moves', () => {
    assert.deepEqual(feed(...started, [200, { type: 'usage', used: 12_400, limit: 200_000 }]).usage, { used: 12_400, limit: 200_000 });
  });

  it('done: the turn ends, nothing streams, and the composer takes text again', () => {
    const c = feed(...started, [200, { type: 'reasoning', text: 'Hm.' }], [300, { type: 'text', piece: 'Yes.' }], [400, { type: 'done' }]);
    assert.equal(c.status, 'ready');
    assert.ok(!isBusy(c));
    assert.deepEqual(lastBlocks(c).at(-1), { kind: 'text', text: 'Yes.', streaming: false });
  });

  it('stopped: what runs is cancelled, the approval waits no more, and a note closes the turn', () => {
    const c = feed(
      ...started,
      [200, { type: 'plan', tasks: [{ title: 'Edit', state: 'running' }, { title: 'Test', state: 'waiting' }] }],
      [300, { type: 'approval', id: 'e', tool: 'edit_file', touches: 'a.rs', risk: 'high' }],
      [400, { type: 'stopped' }],
    );
    assert.equal(c.status, 'stopped');
    assert.equal(c.pending, null);
    const [plan, tool, note] = lastBlocks(c);
    assert.deepEqual(plan, { kind: 'plan', tasks: [{ title: 'Edit', state: 'cancelled' }, { title: 'Test', state: 'waiting' }] });
    assert.equal((tool as { state: string }).state, 'cancelled');
    assert.deepEqual(note, { kind: 'note', note: 'stopped' });
  });

  it('error: the running call fails and the message closes the turn', () => {
    const c = feed(...started, [200, { type: 'tool-start', id: 't', name: 'fetch', summary: 'url' }], [300, { type: 'error', message: 'network down' }]);
    assert.equal(c.status, 'error');
    assert.equal((lastBlocks(c)[0] as { state: string }).state, 'failed');
    assert.deepEqual(lastBlocks(c)[1], { kind: 'note', note: 'error', message: 'network down' });
    assert.ok(!isBusy(c));
  });

  it('every event moves the version on, which the conversation reads to show that something is new', () => {
    assert.equal(feed(...started, [200, { type: 'usage', used: 1, limit: 2 }]).version, 3);
  });
});

describe('the demo', () => {
  it('plays its script on the clock, waits at the approval, and goes on once answered', () => {
    const clock = new ManualClock();
    const got: AgentEvent[] = [];
    const run = play(FIRST, clock, (e) => got.push(e));
    clock.advance(20_000);
    assert.equal(got.at(-1)?.type, 'approval', 'it waits for the answer');
    const before = got.length;
    run.answer('edit', 'once');
    clock.advance(20_000);
    assert.ok(got.length > before);
    assert.equal(got.at(-1)?.type, 'done');
    assert.equal(clock.pending, 0);
  });

  it('Deny plays the steps that cancel the call and close the turn', () => {
    const clock = new ManualClock();
    const got: AgentEvent[] = [];
    const run = play(FIRST, clock, (e) => got.push(e));
    clock.advance(20_000);
    got.length = 0;
    run.answer('edit', 'deny');
    clock.advance(20_000);
    assert.deepEqual(
      got.map((e) => e.type),
      ['tool-end', 'plan', 'done'],
    );
    assert.deepEqual(got[0], { type: 'tool-end', id: 'edit', state: 'cancelled', seconds: 0 });
  });

  it('stop drops what is left', () => {
    const clock = new ManualClock();
    const got: AgentEvent[] = [];
    const run = play(SECOND, clock, (e) => got.push(e));
    clock.advance(500);
    run.stop();
    const count = got.length;
    clock.advance(20_000);
    assert.equal(got.length, count);
    assert.equal(clock.pending, 0);
  });
});

describe('what the components write', () => {
  it('counts of a diff as +2 -1', () => {
    assert.equal(
      diffCounts({ path: 'a', lines: [{ kind: 'add', number: 1, text: '' }, { kind: 'add', number: 2, text: '' }, { kind: 'remove', number: 1, text: '' }] }).text,
      '+2 -1',
    );
  });

  it('durations and token counts, in each language', () => {
    const en = translator('en');
    assert.equal(formatSeconds(en, 'en', 0.2), '0.2 s');
    assert.equal(formatSeconds(en, 'en', 12.4), '12 s');
    assert.equal(formatSeconds(translator('fr'), 'fr', 3.4), '3,4 s');
    assert.equal(formatTokens('en', 12_400), '12.4k');
    assert.equal(formatTokens('en', 200_000), '200k');
    assert.equal(formatTokens('fr', 12_400), '12,4k');
    assert.equal(formatTokens('en', 950), '950');
  });

  it('the code of an answer, between ``` fences, open while it still arrives', () => {
    assert.deepEqual(splitFences('It is an enum:\n```rust\npub enum Theme {\n    Dark,\n}\n```\nThat is all.'), [
      { kind: 'text', text: 'It is an enum:' },
      { kind: 'code', language: 'rust', text: 'pub enum Theme {\n    Dark,\n}', closed: true },
      { kind: 'text', text: 'That is all.' },
    ]);
    assert.deepEqual(splitFences('See:\n```ts\nconst a = 1'), [
      { kind: 'text', text: 'See:' },
      { kind: 'code', language: 'ts', text: 'const a = 1', closed: false },
    ]);
  });
});
