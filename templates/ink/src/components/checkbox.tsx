// A checkbox: Space or Enter ticks and unticks it.

import { useInput } from 'ink';
import { T, useUi } from '../ui.js';

export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  focused: boolean;
}

export function Checkbox({ checked, onChange, label, focused }: CheckboxProps) {
  const { theme, sym } = useUi();
  useInput(
    (input, key) => {
      if (input === ' ' || key.return) onChange(!checked);
    },
    { isActive: focused },
  );
  return (
    <T look={focused ? theme.selected : undefined}>
      <T look={focused ? theme.selected : checked ? theme.accent : undefined}>{checked ? sym.checked : sym.unchecked}</T> {label}
    </T>
  );
}
