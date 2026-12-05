// A dialog: a framed box over the screen with a title, a body and buttons. ← → or Tab move between the buttons,
// Enter or Space presses the chosen one, Esc cancels. The shell places it and gives it the keyboard while it is open.

import { Box, useInput } from 'ink';
import { useState, type ReactNode } from 'react';
import { Frame, opaque, T, useUi } from '../ui.js';

export interface DialogProps {
  title: string;
  width: number;
  /** The buttons, left to right; none closes on Enter as on Esc. */
  actions?: readonly string[];
  /** The button chosen when the dialog opens. */
  initial?: number;
  /** A button drawn in the danger colour (deleting). */
  danger?: number;
  onChoose?: (index: number) => void;
  onCancel: () => void;
  active?: boolean;
  children?: ReactNode;
}

export function Dialog({ title, width, actions = [], initial = 0, danger, onChoose, onCancel, active = true, children }: DialogProps) {
  const { theme } = useUi();
  const [chosen, setChosen] = useState(Math.min(initial, Math.max(0, actions.length - 1)));
  const last = actions.length - 1;
  useInput(
    (input, key) => {
      if (key.escape) onCancel();
      else if (key.return || input === ' ') {
        if (actions.length) onChoose?.(chosen);
        else onCancel();
      } else if (key.leftArrow || (key.tab && key.shift)) setChosen(chosen === 0 ? last : chosen - 1);
      else if (key.rightArrow || key.tab) setChosen(chosen === last ? 0 : chosen + 1);
    },
    { isActive: active },
  );
  return (
    <Frame width={width} title={title} tone="accent" background={opaque(theme.color.surface)}>
      <Box flexDirection="column" paddingY={1}>
        {children}
      </Box>
      {actions.length ? (
        <Box justifyContent="flex-end" columnGap={2} marginBottom={1}>
          {actions.map((action, index) => (
            <T key={index} tone={index === danger ? 'danger' : 'text'} look={index === chosen ? theme.selected : undefined}>
              {`[ ${action} ]`}
            </T>
          ))}
        </Box>
      ) : null}
    </Frame>
  );
}
