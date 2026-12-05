// What a key does to a text being edited: the rules of the text field, kept apart so that other fields that edit
// text (one of several lines) follow the same ones, and the hook that keeps the text and its cursor.

import type { Key } from 'ink';
import { useReducer, useRef } from 'react';

export interface Editing {
  value: string;
  /** Where the cursor is, in characters from the start. */
  cursor: number;
}

const CONTROL = /[\u0000-\u0009\u000b-\u001f\u007f]/g;

/**
 * The text after a key, or null when the key does not edit (Enter, Tab, Esc, ↑ ↓, PgUp PgDn, other Ctrl keys):
 * printable keys type at the cursor, ← → Home End move it, Backspace and Delete erase. With `multiline`, Ctrl+J
 * (a line feed) and Alt+Enter add a line, and pasted lines are kept.
 */
export function editText(state: Editing, input: string, key: Key, o: { multiline?: boolean } = {}): Editing | null {
  const chars = [...state.value];
  const cursor = Math.min(Math.max(0, state.cursor), chars.length);
  const result = (next: string[], at: number): Editing => ({ value: next.join(''), cursor: at });
  const insert = (typed: string[]) => result([...chars.slice(0, cursor), ...typed, ...chars.slice(cursor)], cursor + typed.length);

  if (o.multiline && (input === '\n' || (key.return && key.meta))) return insert(['\n']);
  if (key.return || key.tab || key.escape || key.upArrow || key.downArrow || key.pageUp || key.pageDown) return null;
  if (key.leftArrow) return result(chars, Math.max(0, cursor - 1));
  if (key.rightArrow) return result(chars, Math.min(chars.length, cursor + 1));
  if (key.home) return result(chars, 0);
  if (key.end) return result(chars, chars.length);
  if (key.backspace) return cursor > 0 ? result([...chars.slice(0, cursor - 1), ...chars.slice(cursor)], cursor - 1) : result(chars, cursor);
  if (key.delete) return result([...chars.slice(0, cursor), ...chars.slice(cursor + 1)], cursor);
  if (key.ctrl || key.meta) return null;
  const text = o.multiline ? input.replace(/\r\n?/g, '\n') : input.replace(/[\r\n]+/g, ' ');
  const typed = [...text.replace(CONTROL, '')];
  return typed.length ? insert(typed) : null;
}

/**
 * The text and cursor of a field whose owner keeps the value. Keys that come faster than the owner draws again (a
 * burst read at once) build on each other, not on the value last drawn. When the owner changes the value itself
 * (cleared after sending, a message brought back), the cursor goes to its end.
 */
export function useEditing(value: string, onChange: (value: string) => void): { cursor: number; current: () => Editing; edit: (next: Editing) => void } {
  const latest = useRef<Editing>({ value, cursor: [...value].length });
  const known = useRef(value);
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  if (value !== known.current) {
    known.current = value;
    latest.current = { value, cursor: [...value].length };
  }
  return {
    cursor: Math.min(latest.current.cursor, [...value].length),
    current: () => latest.current,
    edit: (next) => {
      const changed = next.value !== latest.current.value;
      latest.current = next;
      if (changed) {
        known.current = next.value;
        onChange(next.value);
      } else redraw();
    },
  };
}
