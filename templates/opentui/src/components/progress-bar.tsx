// A progress bar: a track of a width, filled in proportion to a value from 0 to 1, with the percentage after it.

import { T, useUi } from '../ui.tsx';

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
    <box flexDirection="row" width={width}>
      <T tone={ratio === 1 ? 'success' : 'accent'} wrap="none">
        {sym.barFull.repeat(full)}
        <T tone="border">{sym.barEmpty.repeat(track - full)}</T>
        <T tone="text" look={focused ? theme.selected : undefined}>
          {percent}
        </T>
      </T>
    </box>
  );
}
