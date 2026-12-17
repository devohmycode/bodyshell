// Conversation: the turns, in a viewport that scrolls. It follows the latest line while the reader is at the bottom;
// PgUp lets go, and a "↓ new" mark shows in the bottom right corner when something arrives meanwhile; End (or PgDn
// down to the bottom) follows again. With the focus, ↑↓ choose among the blocks that fold (reasoning, tool calls)
// and Enter or Space fold or unfold the chosen one.

import { Box, measureElement, useBoxMetrics, useInput, type DOMElement } from 'ink';
import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { T, useUi } from '../../ui.js';
import type { Conversation as ConversationData, Decision } from '../events.js';
import { agentMarks } from '../marks.js';
import { RevealContext } from '../reveal.js';
import { blockKey, Message } from './message.js';

export interface ConversationProps {
  /** The current folding block and the same jump as End, for an external action list. */
  actions?: Ref<{ selected: string | null; latest(): void }>;
  conversation: ConversationData;
  width: number;
  height: number;
  now?: number;
  open?: ReadonlySet<string>;
  onToggle?: (key: string) => void;
  /** ↑↓ choose, Enter and Space fold, End follows again. */
  focused: boolean;
  /** PgUp and PgDn scroll (the conversation or the composer has the focus). */
  scrolling?: boolean;
  approvalFocused?: boolean;
  onAnswer?: (id: string, decision: Decision) => void;
}

/** The keys of the blocks that fold, in order (an approval waiting for its answer is not one). */
function foldingKeys(c: ConversationData): string[] {
  return c.turns.flatMap((turn) =>
    turn.blocks.flatMap((block) => {
      const key = blockKey(turn, block);
      if (!key) return [];
      if (block.kind === 'reasoning' && block.seconds === null) return [];
      if (block.kind === 'tool' && block.approval?.answer === null && c.pending === block.id) return [];
      return [key];
    }),
  );
}

export function Conversation({ conversation, width, height, now, open, onToggle, focused, scrolling = focused, approvalFocused = false, onAnswer, actions }: ConversationProps) {
  const { theme, sym, t } = useUi();
  const content = useRef<DOMElement>(null);
  const { height: contentHeight } = useBoxMetrics(content);
  const [follow, setFollow] = useState(true);
  const [requested, setRequested] = useState(0);
  const [unseen, setUnseen] = useState(false);
  const [chosen, setChosen] = useState<string | null>(null);
  const max = Math.max(0, contentHeight - height);
  const top = follow ? max : Math.min(requested, max);
  const step = Math.max(1, height - 1);

  const keys = foldingKeys(conversation);
  const selected = chosen !== null && keys.includes(chosen) ? chosen : (keys.at(-1) ?? null);

  // Something arrived while the reader looks back: say so in the corner.
  const seen = useRef(conversation.version);
  useEffect(() => {
    if (conversation.version === seen.current) return;
    seen.current = conversation.version;
    if (!follow) setUnseen(true);
  }, [conversation.version, follow]);

  const followAgain = () => {
    setChosen(null);
    setFollow(true);
    setUnseen(false);
  };
  useImperativeHandle(actions, () => ({ selected, latest: followAgain }));
  const scrollTo = (next: number) => {
    if (next >= max) followAgain();
    else {
      setFollow(false);
      setRequested(Math.max(0, next));
    }
  };

  useInput(
    (input, key) => {
      if (key.pageUp) scrollTo(top - step);
      else if (key.pageDown) scrollTo(top + step);
      else if (!focused) return;
      else if (key.end) followAgain();
      else if (key.upArrow || input === 'k') {
        const at = selected === null ? -1 : keys.indexOf(selected);
        if (at > 0) setChosen(keys[at - 1] ?? null);
      } else if (key.downArrow || input === 'j') {
        const at = selected === null ? -1 : keys.indexOf(selected);
        if (at >= 0 && at < keys.length - 1) setChosen(keys[at + 1] ?? null);
      } else if ((key.return || input === ' ') && selected) onToggle?.(selected);
    },
    { isActive: focused || scrolling },
  );

  // A chosen block comes into view: above, up to its top; below, down to its bottom.
  const reveal = useCallback(
    (node: DOMElement) => {
      if (!content.current) return;
      const box = measureElement(node);
      const y = box.y - measureElement(content.current).y;
      const bottom = y + box.height;
      if (y < top) {
        setFollow(false);
        setRequested(y);
      } else if (bottom > top + height) {
        const next = Math.min(y, bottom - height);
        if (next >= max) followAgain();
        else {
          setFollow(false);
          setRequested(next);
        }
      }
    },
    [top, height, max],
  );

  return (
    <Box width={width} height={height} flexDirection="column" flexShrink={0}>
      <RevealContext.Provider value={reveal}>
        <Box height={height} overflow="hidden" contentOffsetY={top} flexDirection="column">
          <Box ref={content} flexDirection="column" flexShrink={0} width={width}>
            {conversation.turns.map((turn, i) => (
              <Box key={turn.id} marginTop={i ? 1 : 0}>
                <Message
                  turn={turn}
                  width={width}
                  now={now ?? 0}
                  pending={conversation.pending}
                  open={open ?? new Set()}
                  selected={focused ? selected : null}
                  approvalFocused={approvalFocused}
                  onAnswer={onAnswer ?? (() => undefined)}
                />
              </Box>
            ))}
          </Box>
        </Box>
      </RevealContext.Provider>
      {unseen && !follow ? (
        <Box position="absolute" bottom={0} right={0}>
          <T look={{ ...theme.accent, bold: true }}>{` ${agentMarks(sym.ascii).more} ${t('agent.new')}`}</T>
        </Box>
      ) : null}
    </Box>
  );
}
