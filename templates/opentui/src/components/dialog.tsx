// A dialog: a framed box over the screen with a title, a body and buttons. ← → or Tab move between the buttons,
// Enter or Space presses the chosen one, Esc cancels; a click presses a button. The shell places it and gives it the
// keyboard while it is open.

import { useState, type ReactNode } from 'react';
import { isKey, isLeft, isPress, isRight, useKeys } from '../keys.ts';
import { Frame, T, useUi } from '../ui.tsx';

export interface DialogProps {
  title: string;
  width: number;
  /** The buttons, left to right; none closes on Enter as on Esc. */
  actions?: readonly string[];
  /** The button chosen when the dialog opens. */
  initial?: number;
  /** A button drawn in the danger colour (deleting). */
  danger?: number | undefined;
  onChoose?: (index: number) => void;
  onCancel: () => void;
  children?: ReactNode;
}

export function Dialog({ title, width, actions = [], initial = 0, danger, onChoose, onCancel, children }: DialogProps) {
  const { theme } = useUi();
  const [chosen, setChosen] = useState(Math.min(initial, Math.max(0, actions.length - 1)));
  const last = actions.length - 1;
  useKeys(true, (key) => {
    if (isKey(key, 'escape')) onCancel();
    else if (isPress(key)) {
      if (actions.length) onChoose?.(chosen);
      else onCancel();
    } else if (isLeft(key) || (key.name === 'tab' && key.shift)) setChosen(chosen === 0 ? last : chosen - 1);
    else if (isRight(key) || key.name === 'tab') setChosen(chosen === last ? 0 : chosen + 1);
  });
  return (
    <Frame width={width} title={title} tone="accent" background={theme.color.surface}>
      <box flexDirection="column" paddingY={1}>
        {children}
      </box>
      {actions.length ? (
        <box flexDirection="row" justifyContent="flex-end" columnGap={2} marginBottom={1}>
          {actions.map((action, index) => (
            <T key={index} tone={index === danger ? 'danger' : 'text'} look={index === chosen ? theme.selected : undefined} wrap="none" onMouseDown={() => onChoose?.(index)}>
              {`[ ${action} ]`}
            </T>
          ))}
        </box>
      ) : null}
    </Frame>
  );
}
