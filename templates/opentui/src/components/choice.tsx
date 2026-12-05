// Radio buttons in a row, for a setting: ← → (or h l) choose the previous or next value, Enter or Space the next one;
// a click chooses the value under the pointer. Where the row is too narrow for them all, they go on to the next line.

import { isLeft, isPress, isRight, useKeys } from '../keys.ts';
import { T, useUi } from '../ui.tsx';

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
  useKeys(focused, (key) => {
    if (isLeft(key)) choose(Math.max(0, index - 1));
    else if (isRight(key)) choose(Math.min(last, index + 1));
    else if (isPress(key)) choose(index === last ? 0 : index + 1);
  });
  return (
    <box flexDirection="row" flexWrap="wrap" columnGap={3}>
      {options.map((option, i) => (
        <box key={option.value} flexShrink={0}>
          <T look={i === index ? (focused ? theme.selected : theme.accent) : undefined} wrap="none" onMouseDown={() => choose(i)}>
            {`${i === index ? sym.radioOn : sym.radioOff} ${option.label}`}
          </T>
        </box>
      ))}
    </box>
  );
}
