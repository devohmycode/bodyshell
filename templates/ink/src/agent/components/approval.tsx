// Approval: a card where the agent asks before a tool runs: the tool, what it would touch, the risk (low, medium,
// high) and three choices, Allow once, Always allow and Deny. ← → then Enter answer, or y, a and n at once. Once
// answered, the card gives way to a note on the tool's line.

import { Box, useInput } from 'ink';
import { useState } from 'react';
import { fit } from '../../theme/symbols.js';
import { Frame, T, useUi } from '../../ui.js';
import type { Decision, Risk } from '../events.js';

export interface ApprovalProps {
  tool: string;
  /** What the tool would touch: a path and its counts, a command. */
  touches: string;
  risk: Risk;
  width: number;
  focused: boolean;
  onAnswer: (decision: Decision) => void;
}

/** The card is no wider than this, in a wide terminal. */
export const APPROVAL_WIDTH = 52;

const DECISIONS: readonly Decision[] = ['once', 'always', 'deny'];
const RISK = { low: 'agent.riskLow', medium: 'agent.riskMedium', high: 'agent.riskHigh' } as const;

export function Approval({ tool, touches, risk, width, focused, onAnswer }: ApprovalProps) {
  const { theme, sym, t } = useUi();
  const [choice, setChoice] = useState(0);
  useInput(
    (input, key) => {
      if (key.leftArrow || input === 'h') setChoice(Math.max(0, choice - 1));
      else if (key.rightArrow || input === 'l') setChoice(Math.min(DECISIONS.length - 1, choice + 1));
      else if (key.return || input === ' ') onAnswer(DECISIONS[choice] ?? 'once');
      else if (input === 'y') onAnswer('once');
      else if (input === 'a') onAnswer('always');
      else if (input === 'n') onAnswer('deny');
    },
    { isActive: focused },
  );
  const cardWidth = Math.min(APPROVAL_WIDTH, width);
  const labels = [t('agent.allowOnce'), t('agent.allowAlways'), t('agent.deny')];
  return (
    <Frame
      width={cardWidth}
      title={t('agent.allowTitle', { tool })}
      topMark={t(RISK[risk])}
      topMarkTone={risk === 'high' ? 'danger' : undefined}
      tone="warning"
    >
      <T wrap="truncate-end">{fit(touches, Math.max(1, cardWidth - 4), sym.ellipsis)}</T>
      <Box flexWrap="wrap" columnGap={2}>
        {labels.map((label, i) => (
          <T key={i} look={i === choice ? (focused ? theme.selected : theme.accent) : undefined}>
            {`[ ${label} ]`}
          </T>
        ))}
      </Box>
    </Frame>
  );
}
