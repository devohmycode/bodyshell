// A notification (a toast): a short message in a framed box that the shell shows over the bottom right of the
// content and takes away by itself after a few seconds (useToast). A message wider than the box wraps.

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ColorName } from '../theme/palette.ts';
import { widthOf } from '../theme/symbols.ts';
import { Frame, T, useClock, useUi } from '../ui.tsx';

export type ToastTone = Extract<ColorName, 'accent' | 'success' | 'warning' | 'danger'>;

export interface ToastProps {
  message: string;
  tone?: ToastTone;
  /** The widest the box may be; a longer message wraps. */
  maxWidth: number;
}

/** The width a toast takes for a message. */
export const toastWidth = (message: string, maxWidth: number): number => Math.min(maxWidth, widthOf(message) + 4);

export function Toast({ message, tone = 'accent', maxWidth }: ToastProps) {
  const { theme } = useUi();
  const width = toastWidth(message, maxWidth);
  return (
    <Frame width={width} tone={tone} background={theme.color.surface}>
      <T width={width - 4}>{message}</T>
    </Frame>
  );
}

export interface ToastState {
  id: number;
  message: string;
  tone: ToastTone;
}

/** The toast on screen, and `notify` to show one, which replaces the previous one and goes away after `duration` ms. */
export function useToast(duration = 3000): { toast: ToastState | null; notify: (message: string, tone?: ToastTone) => void } {
  const clock = useClock();
  const [toast, setToast] = useState<ToastState | null>(null);
  const next = useRef(0);
  const notify = useCallback((message: string, tone: ToastTone = 'accent') => {
    next.current += 1;
    setToast({ id: next.current, message, tone });
  }, []);
  useEffect(() => {
    if (!toast) return;
    const timer = clock.setTimeout(() => setToast((current) => (current?.id === toast.id ? null : current)), duration);
    return () => clock.clearTimeout(timer);
  }, [toast, duration, clock]);
  return { toast, notify };
}
