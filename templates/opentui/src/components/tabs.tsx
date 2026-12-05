// Tabs: ← → (or h l), Home and End change the open tab, and so does a click on one; the page shows what belongs
// to it.

import { isKey, isLeft, isRight, useKeys } from '../keys.ts';
import { BOLD, UNDERLINE } from '../theme/palette.ts';
import { T, useUi } from '../ui.tsx';

export interface TabsProps {
  tabs: readonly string[];
  selected: number;
  onChange: (index: number) => void;
  focused: boolean;
}

export function Tabs({ tabs, selected, onChange, focused }: TabsProps) {
  const { theme } = useUi();
  const last = tabs.length - 1;
  useKeys(focused, (key) => {
    if (isLeft(key)) onChange(selected === 0 ? last : selected - 1);
    else if (isRight(key)) onChange(selected === last ? 0 : selected + 1);
    else if (isKey(key, 'home')) onChange(0);
    else if (isKey(key, 'end')) onChange(last);
  });
  return (
    <box flexDirection="row" columnGap={1}>
      {tabs.map((tab, index) => {
        const open = index === selected;
        const look = open ? (focused ? theme.selected : { ...theme.accent, attributes: BOLD | UNDERLINE }) : undefined;
        return (
          <T key={index} tone={open ? 'accent' : 'text-muted'} look={look} wrap="none" onMouseDown={() => onChange(index)}>
            {` ${tab} `}
          </T>
        );
      })}
    </box>
  );
}
