// What the shell gives its pages: the settings and a way to change them, notifications, dialogs, the size of the
// content, and the focus among the page's controls, with the rules its keys follow there.

import { createContext, useContext, useLayoutEffect } from 'react';
import type { ToastTone } from '../components/toast.tsx';
import type { Settings } from '../settings.ts';
import type { Environment, Language } from '../terminal.ts';

/**
 * What has the focus in the content, which says which keys work and which the status bar shows: "scroll" is the
 * content itself, on a page without controls. A text field ("text") takes the printable keys: ?, q and the digits
 * are text there. A page may name kinds of its own and give their rules (PageOptions).
 */
export type ControlKind = 'scroll' | 'list' | 'table' | 'text' | 'checkbox' | 'tabs' | 'choice' | 'button' | 'slider' | 'toggle' | (string & {});

/** A key and what it does, as the status bar shows them: ["Enter", "open"]. */
export type Hint = readonly [key: string, action: string];

/** How the shell treats the keys while a control of a page has the focus. */
export interface KeyRules {
  /** Whether ? opens the help, q quits and 1 … 9 open pages. A text field ("text") leaves all three to itself. */
  help?: boolean;
  quit?: boolean;
  pages?: boolean;
  /** Esc belongs to the control (it stops something) instead of going back to the pane. */
  esc?: boolean;
  /** The keys the status bar shows; the shell's own list for its kinds when left out. */
  hints?: readonly Hint[];
}

export interface PageOptions {
  /** Tab and Shift+Tab go round the page's controls only; Esc leads back to the pane. */
  tabWithinPage?: boolean;
  /** The rules of the page's kinds, by kind. */
  rules?: Readonly<Record<string, KeyRules>>;
}

export interface DialogRequest {
  title: string;
  message: string;
  /** The buttons, left to right. */
  actions: readonly string[];
  initial?: number;
  danger?: number;
  /** The button pressed, or null when the dialog was cancelled (Esc). */
  onClose: (choice: number | null) => void;
}

export interface Shell {
  settings: Settings;
  /** Changes settings, applies them at once and writes settings.toml. */
  update: (patch: Partial<Settings>) => void;
  env: Environment;
  settingsPath: string;
  language: Language;
  notify: (message: string, tone?: ToastTone) => void;
  openDialog: (request: DialogRequest) => void;
  /** The columns the page's text has, inside the content's border and margins. */
  textWidth: number;
  /** The rows of the content area, which a page that fills it (PageDef.fill) has to itself. */
  textHeight: number;
}

export const ShellContext = createContext<Shell | null>(null);

export function useShell(): Shell {
  const shell = useContext(ShellContext);
  if (!shell) throw new Error('useShell() is called outside the shell');
  return shell;
}

export interface PageFocus {
  register: (kinds: readonly ControlKind[], options?: PageOptions) => void;
  /** The focused control of the page, -1 when the focus is in the pane or a dialog is open. */
  index: number;
  focus: (index: number) => void;
}

export const PageFocusContext = createContext<PageFocus>({ register: () => undefined, index: -1, focus: () => undefined });

/**
 * Declares the page's controls in focus order (Tab goes from the pane through them), and says which one has the
 * focus. A page without controls declares none: the content itself then takes the focus and scrolls.
 */
export function usePageControls(
  kinds: readonly ControlKind[],
  options?: PageOptions,
): { index: number; isFocused: (i: number) => boolean; focus: (i: number) => void } {
  const { register, index, focus } = useContext(PageFocusContext);
  const key = JSON.stringify([kinds, options ?? {}]);
  useLayoutEffect(() => {
    const [k, o] = JSON.parse(key) as [ControlKind[], PageOptions];
    register(k, o);
  }, [key, register]);
  return { index, isFocused: (i) => index === i, focus };
}
