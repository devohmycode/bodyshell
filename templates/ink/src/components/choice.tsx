// Radio buttons in a row, for a setting: ← → (or h l) choose the previous or next value, Enter or Space the next one.

import { Box, useInput } from 'ink';
import { T, useUi } from '../ui.js';

export interface Option<V extends string> {
  value: V;
  label: string;
}

export interface ChoiceProps<V extends string> {
  options: readonly Option<V>[];
  value: V;
  onChange: (value: V) => void;
  focused: boolean;
}

export function Choice<V extends string>({ options, value, onChange, focused }: ChoiceProps<V>) {
  const { theme, sym } = useUi();
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  const last = options.length - 1;
  const choose = (i: number) => {
    const option = options[i];
    if (option && i !== index) onChange(option.value);
  };
  useInput(
    (input, key) => {
      if (key.leftArrow || input === 'h') choose(Math.max(0, index - 1));
      else if (key.rightArrow || input === 'l') choose(Math.min(last, index + 1));
      else if (key.return || input === ' ') choose(index === last ? 0 : index + 1);
    },
    { isActive: focused },
  );
  return (
    <Box columnGap={3}>
      {options.map((option, i) => (
        <T key={option.value} look={i === index ? (focused ? theme.selected : theme.accent) : undefined}>
          {i === index ? sym.radioOn : sym.radioOff} {option.label}
        </T>
      ))}
    </Box>
  );
}
