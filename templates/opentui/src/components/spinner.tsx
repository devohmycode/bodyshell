// A spinner: a turning mark before a label while something runs. Stopped, it shows the label alone. It turns on the
// renderer's animation clock, which draws a frame only when a mark is due.

import { useAnimationTick } from '@opentui/react';
import { useState } from 'react';
import { T, useUi } from '../ui.tsx';

export interface SpinnerProps {
  label: string;
  active?: boolean;
  /** Marks shown in a second. */
  fps?: number;
}

export function Spinner({ label, active = true, fps = 12 }: SpinnerProps) {
  const { sym } = useUi();
  const [frame, setFrame] = useState(0);
  useAnimationTick(active ? fps : undefined, () => setFrame((f) => f + 1));
  return (
    <T wrap="none">
      <T tone="accent">{active ? sym.spinner[frame % sym.spinner.length] : ' '}</T>
      {` ${label}`}
    </T>
  );
}
