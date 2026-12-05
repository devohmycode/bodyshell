// A button, shown as [ Label ]: Enter or Space presses it, and so does a click.

import { isPress, useKeys } from '../keys.ts';
import type { ColorName } from '../theme/palette.ts';
import { T, useUi } from '../ui.tsx';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  focused: boolean;
  tone?: ColorName;
}

export function Button({ label, onPress, focused, tone = 'text' }: ButtonProps) {
  const { theme } = useUi();
  useKeys(focused, (key) => {
    if (isPress(key)) onPress();
  });
  return (
    <box flexDirection="row">
      <T tone={tone} look={focused ? theme.selected : undefined} wrap="none" onMouseDown={onPress}>
        {`[ ${label} ]`}
      </T>
    </box>
  );
}
