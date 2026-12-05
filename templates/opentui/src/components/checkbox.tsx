// A checkbox: Space or Enter ticks and unticks it, and so does a click.

import { isPress, useKeys } from '../keys.ts';
import { T, useUi } from '../ui.tsx';

export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  focused: boolean;
}

export function Checkbox({ checked, onChange, label, focused }: CheckboxProps) {
  const { theme, sym } = useUi();
  useKeys(focused, (key) => {
    if (isPress(key)) onChange(!checked);
  });
  return (
    <box flexDirection="row">
      <T look={focused ? theme.selected : undefined} wrap="none" onMouseDown={() => onChange(!checked)}>
        <T look={focused ? theme.selected : checked ? theme.accent : undefined}>{checked ? sym.checked : sym.unchecked}</T>
        {` ${label}`}
      </T>
    </box>
  );
}
