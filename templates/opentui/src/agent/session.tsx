// The Agent page's state for the whole session: the conversation, the composer's draft, the messages sent, what is
// unfolded, and the answer in progress. The shell keeps this provider around every page (PageDef.keep), so the
// conversation and Always allow last until the app closes, whatever page is open. Always allow is never saved.

import type { Clock } from '@opentui/core';
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react';
import { useClock } from '../ui.tsx';
import { applyEvent, emptyConversation, isBusy, type AgentEvent, type AnswerEvent, type Conversation, type Decision } from './events.ts';
import type { AgentRun, AgentSource } from './source.ts';

export interface AgentOptionsValue {
  /** The clock the demo and the thinking time run on; the renderer's when it is left out (a ManualClock in tests). */
  clock?: Clock;
  /** Where the events come from; the session's own source when it is left out. */
  source?: AgentSource;
}

/** Wrap the app in <AgentOptions.Provider value={{ source }}> to plug in your own agent (README, "Plugging your agent in"). */
export const AgentOptions = createContext<AgentOptionsValue>({});

interface State {
  conversation: Conversation;
  draft: string;
  history: readonly string[];
  /** The folding blocks that are unfolded, by "turn:block" key. */
  open: ReadonlySet<string>;
  /** The clock's time at the last event or tick, for the thinking time. */
  now: number;
}

type Action =
  | { type: 'event'; event: AgentEvent | AnswerEvent; at: number }
  | { type: 'draft'; text: string }
  | { type: 'sent'; text: string }
  | { type: 'toggle'; key: string }
  | { type: 'tick'; now: number };

function reduce(state: State, action: Action): State {
  switch (action.type) {
    case 'event':
      return { ...state, conversation: applyEvent(state.conversation, action.event, action.at), now: action.at };
    case 'draft':
      return { ...state, draft: action.text };
    case 'sent':
      return { ...state, draft: '', history: [...state.history, action.text] };
    case 'toggle': {
      const open = new Set(state.open);
      if (open.has(action.key)) open.delete(action.key);
      else open.add(action.key);
      return { ...state, open };
    }
    case 'tick':
      return { ...state, now: action.now };
  }
}

export interface AgentSessionValue {
  conversation: Conversation;
  draft: string;
  /** The messages sent, oldest first (↑ in an empty composer brings back the last). */
  history: readonly string[];
  open: ReadonlySet<string>;
  now: number;
  model: string;
  setDraft: (text: string) => void;
  toggle: (key: string) => void;
  /** Sends a message and starts the answer; false when the agent is busy or the message empty. */
  send: (text: string) => boolean;
  simulateFailure?: () => void;
  resume?: () => void;
  /** Stops the answer in progress: the turn ends at once. */
  stop: () => void;
  /** Answers the approval the agent waits for. */
  answer: (id: string, decision: Decision) => void;
}

const SessionContext = createContext<AgentSessionValue | null>(null);

export function useAgentSession(): AgentSessionValue {
  const session = useContext(SessionContext);
  if (!session) throw new Error('useAgentSession() is called outside <AgentSession>');
  return session;
}

interface Running {
  run: AgentRun | null;
}

interface AgentSessionProps {
  /** Makes the source on the session's clock when <AgentOptions> gives none: the demo, in the template. */
  source?: (clock: Clock) => AgentSource;
  children?: ReactNode;
}

export function AgentSession({ source: make, children }: AgentSessionProps) {
  const options = useContext(AgentOptions);
  const rendererClock = useClock();
  const clock = options.clock ?? rendererClock;
  const source = useMemo(() => {
    const given = options.source ?? make?.(clock);
    if (!given) throw new Error('<AgentSession> has no source: give it one, or wrap it in <AgentOptions.Provider value={{ source }}>');
    return given;
  }, [options.source, make, clock]);
  const [state, dispatch] = useReducer(reduce, undefined, (): State => ({
    conversation: emptyConversation(),
    draft: '',
    history: [],
    open: new Set<string>(),
    now: clock.now(),
  }));
  const stateRef = useRef(state);
  stateRef.current = state;
  const running = useRef<Running | null>(null);
  /** The tools the person always allows, until the app closes. */
  const always = useRef(new Set<string>());

  const apply = useCallback((event: AgentEvent | AnswerEvent) => dispatch({ type: 'event', event, at: clock.now() }), [clock]);

  const start = useCallback(
    (launch: (emit: (event: AgentEvent) => void) => AgentRun, message?: string) => {
      if (running.current || isBusy(stateRef.current.conversation)) return false;
      if (message) {
        apply({ type: 'message', who: 'user', text: message });
        dispatch({ type: 'sent', text: message });
      }
      const holder: Running = { run: null };
      running.current = holder;
      const emit = (event: AgentEvent) => {
        if (running.current !== holder) return; // stopped, or an older answer
        apply(event);
        if (event.type === 'approval' && always.current.has(event.tool)) {
          apply({ type: 'answer', id: event.id, decision: 'always' });
          holder.run?.answer(event.id, 'always');
        }
        if (event.type === 'done' || event.type === 'stopped' || event.type === 'error') running.current = null;
      };
      holder.run = launch(emit);
      return true;
    },
    [apply],
  );
  const send = useCallback(
    (text: string) => !!text.trim() && start((emit) => source.start(text.trim(), emit), text.trim()),
    [start, source],
  );

  const stop = useCallback(() => {
    const holder = running.current;
    if (!holder) return;
    running.current = null;
    holder.run?.stop();
    apply({ type: 'stopped' });
  }, [apply]);

  const answer = useCallback(
    (id: string, decision: Decision) => {
      const turn = stateRef.current.conversation.turns.at(-1);
      const tool = turn?.blocks.find((b) => b.kind === 'tool' && b.id === id);
      if (decision === 'always' && tool?.kind === 'tool') always.current.add(tool.name);
      apply({ type: 'answer', id, decision });
      running.current?.run?.answer(id, decision);
    },
    [apply],
  );

  // While the model thinks, the time it has thought for moves every second.
  const thinking = state.conversation.turns.at(-1)?.blocks.some((b) => b.kind === 'reasoning' && b.seconds === null) ?? false;
  useEffect(() => {
    if (!thinking) return;
    const handle = clock.setInterval(() => dispatch({ type: 'tick', now: clock.now() }), 1000);
    return () => clock.clearInterval(handle);
  }, [thinking, clock]);

  // The app closes: the answer in progress stops with it.
  useEffect(
    () => () => {
      running.current?.run?.stop();
      running.current = null;
    },
    [],
  );

  const setDraft = useCallback((text: string) => dispatch({ type: 'draft', text }), []);
  const toggle = useCallback((key: string) => dispatch({ type: 'toggle', key }), []);
  const value = useMemo<AgentSessionValue>(
    () => ({
      ...state, model: source.model, setDraft, toggle, send, stop, answer,
      simulateFailure: source.simulateFailure && (() => start(source.simulateFailure!.bind(source))),
      resume: source.resume && (() => {
        if (['error', 'stopped'].includes(stateRef.current.conversation.status)) start(source.resume!.bind(source));
      }),
    }),
    [state, source, start, setDraft, toggle, send, stop, answer],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
