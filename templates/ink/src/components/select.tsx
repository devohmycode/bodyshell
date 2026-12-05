// A drop-down value for a setting with a few choices, shown as [ English ▾ ]: ← → (or h l) step through the values,
// Enter or Space go to the next one.

import { useInput } from 'ink';
import { fit } from '../theme/symbols.js';
import { T, useUi } from '../ui.js';
import type { Option } from './choice.js';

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
  useInput(
    (input, key) => {
      if (key.leftArrow || input === 'h') choose(index === 0 ? last : index - 1);
      else if (key.rightArrow || input === 'l' || key.return || input === ' ') choose(index === last ? 0 : index + 1);
    },
    { isActive: focused },
  );
  const label = fit(options[index]?.label ?? '', width, sym.ellipsis).padEnd(width);
  return (
    <T look={focused ? theme.selected : undefined}>
      [ <T look={focused ? theme.selected : theme.accent}>{label}</T> {sym.dropdown} ]
    </T>
  );
}
