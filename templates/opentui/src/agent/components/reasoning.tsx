// Reasoning: "Thinking… 3 s" and the thought as it grows while the model thinks, then folded as "▸ Thought for
// 4 s"; unfolded ("▾"), its text. The conversation unfolds it with Enter or Space.

import { fit } from '../../theme/symbols.ts';
import { T, useUi } from '../../ui.tsx';
import { agentMarks } from '../marks.ts';

export interface ReasoningProps {
  text: string;
  /** How long the model thought, or null while it still thinks. */
  seconds: number | null;
  /** While it thinks: how long it has thought so far. */
  elapsed?: number;
  open?: boolean;
  /** Chosen in the focused conversation: its header is highlighted. */
  selected?: boolean;
  width: number;
}

export function Reasoning({ text, seconds, elapsed = 0, open = false, selected = false, width }: ReasoningProps) {
  const { theme, sym, t } = useUi();
  const marks = agentMarks(sym.ascii);
  const thinking = seconds === null;
  const header = thinking
    ? t('agent.thinking', { ellipsis: sym.ellipsis, seconds: elapsed })
    : `${open ? marks.unfolded : marks.folded} ${t('agent.thought', { seconds })}`;
  return (
    <box flexDirection="column" width={width}>
      <T tone="text-muted" look={selected ? theme.selected : undefined} wrap="none">
        {selected ? fit(header, width, sym.ellipsis).padEnd(width) : fit(header, width, sym.ellipsis)}
      </T>
      {(thinking || open) && text ? (
        <box paddingLeft={2}>
          <T tone="text-muted" width={Math.max(1, width - 2)}>
            {text}
          </T>
        </box>
      ) : null}
    </box>
  );
}
