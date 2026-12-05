// A drop-down value for a setting with a few choices, shown as [ English ▾ ]: ← → (or h l) step through the values,
// Enter, Space or a click go to the next one.

import { isLeft, isPress, isRight, useKeys } from '../keys.ts';
import { fit } from '../theme/symbols.ts';
import { T, useUi } from '../ui.tsx';
import type { Option } from './choice.tsx';

export interface SelectProps<V extends string> {
  options: readonly Option<V>[];
  value: V;
  onChange: (value: V) => void;
  focused: boolean;
  /** The columns of the value between the brackets. */
  width?: number;
}

export function Select<V extends string>({ options, value, onChange, focused, width = 20 }: SelectProps<V>) {
  const { theme, sym } = useUi();
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  const last = options.length - 1;
  const choose = (i: number) => {
    const option = options[i];
    if (option && i !== index) onChange(option.value);
  };
  const next = () => choose(index === last ? 0 : index + 1);
  useKeys(focused, (key) => {
    if (isLeft(key)) choose(index === 0 ? last : index - 1);
    else if (isRight(key) || isPress(key)) next();
  });
  const label = fit(options[index]?.label ?? '', width, sym.ellipsis).padEnd(width);
  return (
    <box flexDirection="row">
      <T look={focused ? theme.selected : undefined} wrap="none" onMouseDown={next}>
        {'[ '}
        <T look={focused ? theme.selected : theme.accent}>{label}</T>
        {` ${sym.dropdown} ]`}
      </T>
    </box>
  );
}
