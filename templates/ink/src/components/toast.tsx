// A notification (a toast): a short message in a framed box that the shell shows over the bottom right of the
// content and takes away by itself after a few seconds (useToast). A message wider than the box wraps.

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ColorName } from '../theme/palette.js';
import { widthOf } from '../theme/symbols.js';
import { Frame, opaque, T, useUi } from '../ui.js';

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
  return (
    <Frame width={toastWidth(message, maxWidth)} tone={tone} background={opaque(theme.color.surface)}>
      <T>{message}</T>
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
  const [toast, setToast] = useState<ToastState | null>(null);
  const next = useRef(0);
  const notify = useCallback((message: string, tone: ToastTone = 'accent') => {
    next.current += 1;
    setToast({ id: next.current, message, tone });
  }, []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast((current) => (current?.id === toast.id ? null : current)), duration);
    return () => clearTimeout(timer);
  }, [toast, duration]);
  return { toast, notify };
}
