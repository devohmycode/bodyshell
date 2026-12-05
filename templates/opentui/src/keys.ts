// Keys, as OpenTUI names them (key.name: "up", "return", "space", "escape", "tab", "pageup"…, or the character), and
// the hook a component reads them with while it has the focus.

import type { KeyEvent } from '@opentui/core';
import { useKeyboard } from '@opentui/react';

/** A key pressed without Ctrl, Alt or the system key. */
const bare = (key: KeyEvent): boolean => !key.ctrl && !key.meta && !key.option && !key.super;

/** Whether the key is this one, pressed alone (Shift apart). */
export const isKey = (key: KeyEvent, ...names: string[]): boolean => bare(key) && names.includes(key.name);

export const isUp = (key: KeyEvent): boolean => isKey(key, 'up', 'k');
export const isDown = (key: KeyEvent): boolean => isKey(key, 'down', 'j');
export const isLeft = (key: KeyEvent): boolean => isKey(key, 'left', 'h');
export const isRight = (key: KeyEvent): boolean => isKey(key, 'right', 'l');
export const isEnter = (key: KeyEvent): boolean => isKey(key, 'return', 'kpenter');
/** Enter or Space: opens, presses, ticks. */
export const isPress = (key: KeyEvent): boolean => isEnter(key) || isKey(key, 'space');
export const isCtrl = (key: KeyEvent, name: string): boolean => key.ctrl && !key.meta && !key.option && key.name === name;

/**
 * The character a key types, "" when it types none: "?", "q", "3". It is read from what the terminal sent, so that
 * a character typed with Shift (? on many keyboards, the digits on a French one) is the character itself.
 */
export const typed = (key: KeyEvent): string => (bare(key) && [...key.sequence].length === 1 && key.sequence >= ' ' ? key.sequence : '');

/**
 * Reads the keys while `active` holds (a control has the focus, a dialog is open). Every handler of the app sees
 * every key, in the order the components were mounted, children before the shell; a key that an earlier one kept
 * to itself (key.preventDefault()) is skipped.
 */
export function useKeys(active: boolean, handler: (key: KeyEvent) => void): void {
  useKeyboard((key) => {
    if (active && !key.defaultPrevented) handler(key);
  });
}
