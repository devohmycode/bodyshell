// A progress bar: a track of a width, filled in proportion to a value from 0 to 1, with the percentage after it.

import { Box } from 'ink';
import { T, useUi } from '../ui.js';

export interface ProgressBarProps {
  /** From 0 to 1; values outside are clamped. */
  value: number;
  /** The whole width, percentage included. */
  width: number;
  focused?: boolean;
}

export function ProgressBar({ value, width, focused = false }: ProgressBarProps) {
  const { theme, sym } = useUi();
  const ratio = Math.min(1, Math.max(0, value));
  const percent = `${Math.round(ratio * 100)}%`.padStart(5);
  const track = Math.max(1, width - percent.length);
  const full = Math.round(ratio * track);
  return (
    <Box width={width}>
      <T tone={ratio === 1 ? 'success' : 'accent'}>{sym.barFull.repeat(full)}</T>
      <T tone="border">{sym.barEmpty.repeat(track - full)}</T>
      <T look={focused ? theme.selected : undefined}>{percent}</T>
    </Box>
  );
}
