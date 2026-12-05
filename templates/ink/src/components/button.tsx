// A button, shown as [ Label ]: Enter or Space presses it.

import { useInput } from 'ink';
import type { ColorName } from '../theme/palette.js';
import { T, useUi } from '../ui.js';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  focused: boolean;
  tone?: ColorName;
}

export function Button({ label, onPress, focused, tone = 'text' }: ButtonProps) {
  const { theme } = useUi();
  useInput(
    (input, key) => {
      if (key.return || input === ' ') onPress();
    },
    { isActive: focused },
  );
  return (
    <T tone={tone} look={focused ? theme.selected : undefined}>
      {`[ ${label} ]`}
    </T>
  );
}
