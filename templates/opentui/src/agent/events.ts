// The conversation of the Agent page as plain data, the events an agent sends, and the one function that applies an
// event to the conversation. That function is pure: tests feed it events and look at the result, without a clock or
// a terminal (the time an event came is one of its arguments).

export type Who = 'user' | 'assistant';
export type TaskState = 'waiting' | 'running' | 'done' | 'failed' | 'cancelled';
export type Risk = 'low' | 'medium' | 'high';
/** The person's answer to an approval: allow once, always allow (until the app closes), deny. */
export type Decision = 'once' | 'always' | 'deny';
/** What the agent is doing, for the status line. */
export type AgentStatus = 'ready' | 'thinking' | 'writing' | 'tool' | 'approval' | 'stopped' | 'error';

export interface Task {
  title: string;
  state: TaskState;
}

export interface DiffLine {
  kind: 'context' | 'add' | 'remove';
  /** The line's number: in the old file for a removed line, in the new one otherwise. */
  number: number;
  text: string;
}

export interface DiffData {
  path: string;
  lines: readonly DiffLine[];
}

export interface CodeData {
  language: string;
  text: string;
}

export type ToolResult = { kind: 'text'; text: string } | { kind: 'diff'; diff: DiffData } | { kind: 'code'; code: CodeData };

export type ApprovalEvent = { type: 'approval'; id: string; tool: string; touches: string; risk: Risk };

/** What an agent sends while it answers. */
export type AgentEvent =
  | { type: 'message'; who: Who; text: string }
  | { type: 'reasoning'; text: string }
  | { type: 'reasoning-end' }
  | { type: 'text'; piece: string }
  | { type: 'plan'; tasks: readonly Task[] }
  | { type: 'tool-start'; id: string; name: string; summary: string; args?: string }
  | ApprovalEvent
  | { type: 'tool-end'; id: string; state: 'done' | 'failed' | 'cancelled'; result?: ToolResult; seconds: number }
  | { type: 'usage'; used: number; limit: number }
  | { type: 'done' }
  | { type: 'stopped' }
  | { type: 'error'; message: string };

/** What the page adds itself: the person's answer to an approval. */
export type AnswerEvent = { type: 'answer'; id: string; decision: Decision };

export interface Approval {
  touches: string;
  risk: Risk;
  answer: Decision | null;
}

export type Block =
  | { kind: 'text'; text: string; streaming: boolean }
  | { kind: 'reasoning'; id: string; text: string; startedAt: number; seconds: number | null }
  | { kind: 'plan'; tasks: readonly Task[] }
  | {
      kind: 'tool';
      id: string;
      name: string;
      summary: string;
      args?: string;
      state: TaskState;
      result?: ToolResult;
      seconds?: number;
      approval?: Approval;
    }
  | { kind: 'note'; note: 'stopped' }
  | { kind: 'note'; note: 'error'; message: string };

export interface Turn {
  id: number;
  who: Who;
  blocks: readonly Block[];
}

export interface Conversation {
  turns: readonly Turn[];
  status: AgentStatus;
  usage: { used: number; limit: number } | null;
  /** The tool call waiting for the person's answer. */
  pending: string | null;
  /** Grows with every event: what the conversation compares to show that something new came. */
  version: number;
}

export const emptyConversation = (): Conversation => ({ turns: [], status: 'ready', usage: null, pending: null, version: 0 });

/** Whether the agent is answering or waiting for an approval: the composer takes no text then. */
export const isBusy = (c: Conversation): boolean => c.status !== 'ready' && c.status !== 'stopped' && c.status !== 'error';

/** The counts of a diff, always written "+2 -1". */
export function diffCounts(diff: DiffData): { added: number; removed: number; text: string } {
  const added = diff.lines.filter((l) => l.kind === 'add').length;
  const removed = diff.lines.filter((l) => l.kind === 'remove').length;
  return { added, removed, text: `+${added} -${removed}` };
}

type ToolBlock = Extract<Block, { kind: 'tool' }>;

/** Text blocks stop showing that more is coming. */
const settle = (blocks: readonly Block[]): Block[] => blocks.map((b) => (b.kind === 'text' && b.streaming ? { ...b, streaming: false } : b));

/** A thought still going ends now. */
const endReasoning = (blocks: readonly Block[], at: number): Block[] =>
  blocks.map((b) => (b.kind === 'reasoning' && b.seconds === null ? { ...b, seconds: Math.max(0, Math.round((at - b.startedAt) / 1000)) } : b));

/** The turn the agent writes into: the last one when it is the assistant's, else a new one. */
function assistantTurn(c: Conversation): { turns: Turn[]; turn: Turn } {
  const turns = [...c.turns];
  const last = turns.at(-1);
  if (last && last.who === 'assistant') return { turns: turns.slice(0, -1), turn: last };
  return { turns, turn: { id: (last?.id ?? 0) + 1, who: 'assistant', blocks: [] } };
}

function withTurn(c: Conversation, change: (blocks: readonly Block[]) => readonly Block[], patch: Partial<Conversation> = {}): Conversation {
  const { turns, turn } = assistantTurn(c);
  return { ...c, ...patch, turns: [...turns, { ...turn, blocks: change(turn.blocks) }] };
}

function changeTool(blocks: readonly Block[], id: string, change: (tool: ToolBlock) => ToolBlock): { blocks: Block[]; found: boolean } {
  let found = false;
  const next = blocks.map((b) => {
    if (b.kind !== 'tool' || b.id !== id) return b;
    found = true;
    return change(b);
  });
  return { blocks: next, found };
}

/** The turn ends: nothing streams, a thought ends, what was running takes `state`, an optional note closes it. */
function endTurn(c: Conversation, at: number, status: AgentStatus, running: TaskState | null, note: Block | null): Conversation {
  const last = c.turns.at(-1);
  if (!last || last.who !== 'assistant') return { ...c, status, pending: null };
  const blocks = endReasoning(settle(last.blocks), at).map((b): Block => {
    if (running && b.kind === 'tool' && (b.state === 'running' || b.state === 'waiting')) return { ...b, state: running };
    if (running && b.kind === 'plan') return { ...b, tasks: b.tasks.map((t) => (t.state === 'running' ? { ...t, state: running } : t)) };
    return b;
  });
  return { ...c, status, pending: null, turns: [...c.turns.slice(0, -1), { ...last, blocks: note ? [...blocks, note] : blocks }] };
}

/** The conversation once an event has come, at `at` milliseconds. */
export function applyEvent(c: Conversation, event: AgentEvent | AnswerEvent, at: number): Conversation {
  const next = apply(c, event, at);
  return { ...next, version: c.version + 1 };
}

function apply(c: Conversation, e: AgentEvent | AnswerEvent, at: number): Conversation {
  switch (e.type) {
    case 'message': {
      const id = (c.turns.at(-1)?.id ?? 0) + 1;
      const blocks: Block[] = e.text ? [{ kind: 'text', text: e.text, streaming: false }] : [];
      const turns = c.turns.map((t) => ({ ...t, blocks: settle(t.blocks) }));
      return { ...c, status: 'thinking', turns: [...turns, { id, who: e.who, blocks }] };
    }
    case 'reasoning':
      return withTurn(
        c,
        (blocks) => {
          const last = blocks.at(-1);
          if (last?.kind === 'reasoning' && last.seconds === null) return [...blocks.slice(0, -1), { ...last, text: last.text + e.text }];
          return [...settle(blocks), { kind: 'reasoning', id: `reasoning-${blocks.length}`, text: e.text, startedAt: at, seconds: null }];
        },
        { status: 'thinking' },
      );
    case 'reasoning-end':
      return withTurn(c, (blocks) => endReasoning(blocks, at));
    case 'text':
      return withTurn(
        c,
        (blocks) => {
          const last = blocks.at(-1);
          if (last?.kind === 'text' && last.streaming) return [...blocks.slice(0, -1), { ...last, text: last.text + e.piece }];
          return [...endReasoning(blocks, at), { kind: 'text', text: e.piece, streaming: true }];
        },
        { status: 'writing' },
      );
    case 'plan':
      return withTurn(c, (blocks) => {
        const index = blocks.findIndex((b) => b.kind === 'plan');
        if (index < 0) return [...settle(blocks), { kind: 'plan', tasks: e.tasks }];
        return blocks.map((b, i) => (i === index ? { kind: 'plan', tasks: e.tasks } : b));
      });
    case 'tool-start':
      return withTurn(
        c,
        (blocks) => {
          const change = (tool: ToolBlock): ToolBlock => ({ ...tool, name: e.name, summary: e.summary, state: 'running', ...(e.args !== undefined ? { args: e.args } : {}) });
          const { blocks: changed, found } = changeTool(blocks, e.id, change);
          if (found) return changed;
          return [...settle(blocks), change({ kind: 'tool', id: e.id, name: e.name, summary: e.summary, state: 'running' })];
        },
        { status: 'tool' },
      );
    case 'approval':
      return withTurn(
        c,
        (blocks) => {
          const approval: Approval = { touches: e.touches, risk: e.risk, answer: null };
          const { blocks: changed, found } = changeTool(blocks, e.id, (tool) => ({ ...tool, state: 'waiting', approval }));
          if (found) return changed;
          return [...settle(blocks), { kind: 'tool', id: e.id, name: e.tool, summary: e.touches, state: 'waiting', approval }];
        },
        { status: 'approval', pending: e.id },
      );
    case 'answer':
      return withTurn(c, (blocks) => changeTool(blocks, e.id, (tool) => (tool.approval ? { ...tool, approval: { ...tool.approval, answer: e.decision } } : tool)).blocks, {
        status: 'thinking',
        pending: c.pending === e.id ? null : c.pending,
      });
    case 'tool-end':
      return withTurn(
        c,
        (blocks) =>
          changeTool(blocks, e.id, (tool) => ({ ...tool, state: e.state, seconds: e.seconds, ...(e.result ? { result: e.result } : {}) })).blocks,
        { status: 'thinking', pending: c.pending === e.id ? null : c.pending },
      );
    case 'usage':
      return { ...c, usage: { used: e.used, limit: e.limit } };
    case 'done':
      return endTurn(c, at, 'ready', null, null);
    case 'stopped':
      return endTurn(c, at, 'stopped', 'cancelled', { kind: 'note', note: 'stopped' });
    case 'error':
      return endTurn(c, at, 'error', 'failed', { kind: 'note', note: 'error', message: e.message });
  }
}
