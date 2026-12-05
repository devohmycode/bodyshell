// A spinner: a turning mark before a label while something runs. Stopped, it shows the label alone.

import { useAnimation } from 'ink';
import { T, useUi } from '../ui.js';

export interface SpinnerProps {
  label: string;
  active?: boolean;
  /** Milliseconds between two frames. */
  interval?: number;
}

export function Spinner({ label, active = true, interval = 80 }: SpinnerProps) {
  const { sym } = useUi();
  const { frame } = useAnimation({ interval, isActive: active });
  return (
    <T>
      <T tone="accent">{active ? sym.spinner[frame % sym.spinner.length] : ' '}</T> {label}
    </T>
  );
}
