// Where the Agent page's events come from. The template plugs in the demo (demo.ts); an app plugs in its own model
// or agent by writing an AgentSource and giving it to <AgentOptions> (session.tsx). The template holds no network
// code and no key.

import type { AgentEvent, Decision } from './events.ts';

/** One answer in progress. */
export interface AgentRun {
  /** The person's answer to an approval the run asked for (an `approval` event with this id). */
  answer(id: string, decision: Decision): void;
  /** Stops the answer. The page ends the turn at once and ignores what the run sends afterwards. */
  stop(): void;
}

export interface AgentSource {
  /** The model's name, for the status line. */
  model: string;
  /**
   * Answers a message: sends events through `emit` (message, reasoning, text, plan, tool-start, approval, tool-end,
   * usage) until it sends done, stopped or error. Events may come at any time, from timers or a network.
   */
  start(message: string, emit: (event: AgentEvent) => void): AgentRun;
  /** Optional offline example. Each attempt starts a separate assistant turn. */
  simulateFailure?(emit: (event: AgentEvent) => void): AgentRun;
  resume?(emit: (event: AgentEvent) => void): AgentRun;
}
