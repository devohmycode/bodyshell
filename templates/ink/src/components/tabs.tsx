// Tabs: ← → (or h l), Home and End change the open tab; the page shows what belongs to it.

import { Box, useInput } from 'ink';
import { T, useUi } from '../ui.js';

export interface TabsProps {
  tabs: readonly string[];
  selected: number;
  onChange: (index: number) => void;
  focused: boolean;
}

export function Tabs({ tabs, selected, onChange, focused }: TabsProps) {
  const { theme } = useUi();
  const last = tabs.length - 1;
  useInput(
    (input, key) => {
      if (key.leftArrow || input === 'h') onChange(selected === 0 ? last : selected - 1);
      else if (key.rightArrow || input === 'l') onChange(selected === last ? 0 : selected + 1);
      else if (key.home) onChange(0);
      else if (key.end) onChange(last);
    },
    { isActive: focused },
  );
  return (
    <Box columnGap={1}>
      {tabs.map((tab, index) => {
        const open = index === selected;
        const look = open ? (focused ? theme.selected : { ...theme.accent, bold: true, underline: true }) : undefined;
        return (
          <T key={index} tone={open ? 'accent' : 'text-muted'} look={look}>
            {` ${tab} `}
          </T>
        );
      })}
    </Box>
  );
}
