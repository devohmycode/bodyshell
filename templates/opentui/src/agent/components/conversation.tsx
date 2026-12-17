// Conversation: the turns, in OpenTUI's scroll box, which sticks to the bottom: it follows the latest line while the
// reader is there. PgUp (or the wheel) lets go, and a "↓ new" mark shows in the bottom right corner when something
// arrives meanwhile; End (or PgDn down to the bottom) follows again. With the focus, ↑↓ choose among the blocks that
// fold (reasoning, tool calls) and Enter or Space fold or unfold the chosen one.

import type { Renderable, ScrollBoxRenderable } from '@opentui/core';
import { useCallback, useEffect, useRef, useState, useImperativeHandle, type Ref } from 'react';
import { isDown, isKey, isPress, isUp, useKeys } from '../../keys.ts';
import { BOLD } from '../../theme/palette.ts';
import { T, useUi } from '../../ui.tsx';
import type { Conversation as ConversationData, Decision } from '../events.ts';
import { agentMarks } from '../marks.ts';
import { RevealContext } from '../reveal.tsx';
import { blockKey, Message } from './message.tsx';

export interface ConversationProps {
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

const NO_BLOCKS: ReadonlySet<string> = new Set();

export function Conversation({ conversation, width, height, now, open, onToggle, focused, scrolling = focused, approvalFocused = false, onAnswer, actions }: ConversationProps) {
  const { theme, sym, t } = useUi();
  const box = useRef<ScrollBoxRenderable>(null);
  /** Whether the view is at the bottom, following the latest line. */
  const follow = useRef(true);
  const [unseen, setUnseen] = useState(false);
  const [chosen, setChosen] = useState<string | null>(null);
  const step = Math.max(1, height - 1);

  const keys = foldingKeys(conversation);
  const selected = chosen !== null && keys.includes(chosen) ? chosen : (keys.at(-1) ?? null);

  // The scroll box says when its offset moves (a key, the wheel, a block brought into view): back at the bottom, it
  // follows again and nothing is unseen any more.
  useEffect(() => {
    const node = box.current;
    if (!node) return;
    node.verticalScrollBar.onChange = () => {
      if (node.isDestroyed) return;
      follow.current = node.scrollTop + node.viewport.height >= node.scrollHeight;
      if (follow.current) setUnseen(false);
    };
    return () => {
      node.verticalScrollBar.onChange = undefined;
    };
  }, []);

  // Something arrived while the reader looks back: say so in the corner.
  const seen = useRef(conversation.version);
  useEffect(() => {
    if (conversation.version === seen.current) return;
    seen.current = conversation.version;
    if (!follow.current) setUnseen(true);
  }, [conversation.version]);

  const followAgain = () => {
    setChosen(null);
    box.current?.scrollTo(Number.POSITIVE_INFINITY);
    follow.current = true;
    setUnseen(false);
  };

  useImperativeHandle(actions, () => ({ selected, latest: followAgain }));
  useKeys(focused || scrolling, (key) => {
    if (isKey(key, 'pageup', 'pagedown')) {
      key.preventDefault();
      box.current?.scrollBy(key.name === 'pageup' ? -step : step);
      return;
    }
    if (!focused) return;
    if (isKey(key, 'end')) followAgain();
    else if (isUp(key)) {
      const at = selected === null ? -1 : keys.indexOf(selected);
      if (at > 0) setChosen(keys[at - 1] ?? null);
    } else if (isDown(key)) {
      const at = selected === null ? -1 : keys.indexOf(selected);
      if (at >= 0 && at < keys.length - 1) setChosen(keys[at + 1] ?? null);
    } else if (isPress(key) && selected) onToggle?.(selected);
  });

  // A chosen block comes into view, moving the view as little as it can.
  const reveal = useCallback((node: Renderable) => box.current?.scrollChildIntoView(node, { align: 'nearest' }), []);

  return (
    <box width={width} height={height} flexShrink={0}>
      <RevealContext.Provider value={reveal}>
        <scrollbox ref={box} width={width} height={height} stickyScroll stickyStart="bottom" scrollbarOptions={{ visible: false }}>
          <box flexDirection="column" flexShrink={0} width={width}>
            {conversation.turns.map((turn, i) => (
              <box key={turn.id} marginTop={i ? 1 : 0}>
                <Message
                  turn={turn}
                  width={width}
                  now={now ?? 0}
                  pending={conversation.pending}
                  open={open ?? NO_BLOCKS}
                  selected={focused ? selected : null}
                  approvalFocused={approvalFocused}
                  onAnswer={onAnswer ?? (() => undefined)}
                />
              </box>
            ))}
          </box>
        </scrollbox>
      </RevealContext.Provider>
      {unseen ? (
        <box position="absolute" bottom={0} right={0} zIndex={1}>
          <T look={{ ...theme.accent, attributes: (theme.accent.attributes ?? 0) | BOLD }} wrap="none">{` ${agentMarks(sym.ascii).more} ${t('agent.new')}`}</T>
        </box>
      ) : null}
    </box>
  );
}
