// Message: one turn: who speaks on its own line (You, Assistant), then its blocks in the order they came, indented
// by two columns: text (with the code blocks of an answer), reasoning, the plan, tool calls and their approvals.

import { T, useUi } from '../../ui.tsx';
import type { Block, Decision, Turn } from '../events.ts';
import { splitFences } from '../lines.ts';
import { Revealed } from '../reveal.tsx';
import { Approval } from './approval.tsx';
import { CodeBlock } from './code-block.tsx';
import { Plan } from './plan.tsx';
import { Reasoning } from './reasoning.tsx';
import { StreamingText } from './streaming-text.tsx';
import { ToolCall } from './tool-call.tsx';

export interface MessageProps {
  turn: Turn;
  width: number;
  /** The clock's time, for the thinking time. */
  now?: number;
  /** The tool call whose approval waits for an answer. */
  pending?: string | null;
  /** The unfolded blocks, by "turn:block" key. */
  open?: ReadonlySet<string>;
  /** The block chosen in the focused conversation, by key. */
  selected?: string | null;
  approvalFocused?: boolean;
  onAnswer?: (id: string, decision: Decision) => void;
}

/** The key of a block that folds (reasoning, tool call), unique in the conversation. */
export const blockKey = (turn: Turn, block: Block): string | null =>
  block.kind === 'reasoning' || block.kind === 'tool' ? `${turn.id}:${block.id}` : null;

function TextBlock({ text, streaming, width }: { text: string; streaming: boolean; width: number }) {
  const segments = splitFences(text);
  return (
    <box flexDirection="column" width={width}>
      {segments.map((segment, i) => {
        const last = streaming && i === segments.length - 1;
        return segment.kind === 'text' ? (
          <StreamingText key={i} text={segment.text} streaming={last} width={width} />
        ) : (
          <box key={i} paddingLeft={2}>
            <CodeBlock language={segment.language} code={segment.text} width={Math.max(1, width - 2)} streaming={last && !segment.closed} />
          </box>
        );
      })}
      {streaming && segments.length === 0 ? <StreamingText text="" streaming width={width} /> : null}
    </box>
  );
}

export function Message({ turn, width, now = 0, pending = null, open, selected = null, approvalFocused = false, onAnswer }: MessageProps) {
  const { t } = useUi();
  const inner = Math.max(1, width - 2);
  return (
    <box flexDirection="column" width={width}>
      {turn.who === 'user' ? (
        <T tone="accent" wrap="none">
          {t('agent.you')}
        </T>
      ) : (
        <T bold wrap="none">
          {t('agent.assistant')}
        </T>
      )}
      <box flexDirection="column" paddingLeft={2} width={width}>
        {turn.blocks.map((block, i) => {
          const key = blockKey(turn, block);
          const chosen = key !== null && key === selected;
          switch (block.kind) {
            case 'text':
              return <TextBlock key={i} text={block.text} streaming={block.streaming} width={inner} />;
            case 'reasoning':
              return (
                <Revealed key={i} active={chosen}>
                  <Reasoning
                    text={block.text}
                    seconds={block.seconds}
                    elapsed={Math.max(0, Math.floor((now - block.startedAt) / 1000))}
                    open={key !== null && (open?.has(key) ?? false)}
                    selected={chosen}
                    width={inner}
                  />
                </Revealed>
              );
            case 'plan':
              return <Plan key={i} tasks={block.tasks} width={inner} />;
            case 'tool':
              if (block.approval && block.approval.answer === null && pending === block.id) {
                return (
                  <Approval
                    key={i}
                    tool={block.name}
                    touches={block.approval.touches}
                    risk={block.approval.risk}
                    width={inner}
                    focused={approvalFocused}
                    onAnswer={(decision) => onAnswer?.(block.id, decision)}
                  />
                );
              }
              return (
                <Revealed key={i} active={chosen}>
                  <ToolCall
                    name={block.name}
                    summary={block.summary}
                    state={block.state}
                    seconds={block.seconds}
                    answer={block.approval?.answer}
                    args={block.args}
                    result={block.result}
                    open={key !== null && (open?.has(key) ?? false)}
                    selected={chosen}
                    width={inner}
                  />
                </Revealed>
              );
            case 'note':
              return block.note === 'error' ? (
                <T key={i} tone="danger" width={inner}>
                  {t('agent.errorNote', { message: block.message })}
                </T>
              ) : (
                <T key={i} tone="text-muted" wrap="none">
                  {t('agent.stoppedNote')}
                </T>
              );
          }
        })}
      </box>
    </box>
  );
}
