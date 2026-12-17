// Composer: the field where a message is written, after its prompt mark ">", with a placeholder while it is empty.
// It grows from one line to five: Enter sends, Ctrl+J or Alt+Enter adds a line, ↑ in an empty composer brings back
// the last message sent; printable keys type, ← → Home End move the cursor, Backspace and Delete erase, and a paste
// goes in whole, its lines kept. While the agent answers it takes no text, and says why when there is a reason to
// give (`notice`). It draws its cursor itself, the cell under it in reverse video.

import { decodePasteBytes, type KeyEvent } from '@opentui/core';
import { usePaste } from '@opentui/react';
import { useReducer, useRef, useImperativeHandle, type Ref } from 'react';
import { isCtrl, isEnter, isKey, typed, useKeys } from '../../keys.ts';
import { T, useUi } from '../../ui.tsx';

export const COMPOSER_MAX_LINES = 5;

export interface ComposerProps {
  lineBreak?: Ref<() => void>;
  value: string;
  onChange: (value: string) => void;
  onSubmit: (value: string) => void;
  /** The last message sent, which ↑ brings back into an empty composer. */
  recall?: string | undefined;
  placeholder: string;
  /** Shown in place of the text while the agent is busy ("Waiting for your answer…"). */
  notice?: string | undefined;
  /** The agent answers: the composer takes no text. */
  busy?: boolean;
  focused: boolean;
  width: number;
}

interface Editing {
  value: string;
  /** Where the cursor is, in characters from the start. */
  cursor: number;
}

const CONTROL = /[\u0000-\u0009\u000b-\u001f\u007f]/g;

/** Ctrl+J (a line feed) or Alt+Enter: a new line. */
const isNewLine = (key: KeyEvent): boolean => key.name === 'linefeed' || isCtrl(key, 'j') || (key.name === 'return' && (key.meta || key.option));

/** The text after a key, or null when the key does not edit (Enter, Tab, Esc, ↑ ↓, PgUp PgDn, other Ctrl keys). */
export function editText(state: Editing, key: KeyEvent): Editing | null {
  const chars = [...state.value];
  const cursor = Math.min(Math.max(0, state.cursor), chars.length);
  const result = (next: string[], at: number): Editing => ({ value: next.join(''), cursor: at });
  if (isNewLine(key)) return insertAt(state, '\n');
  if (isKey(key, 'left')) return result(chars, Math.max(0, cursor - 1));
  if (isKey(key, 'right')) return result(chars, Math.min(chars.length, cursor + 1));
  if (isKey(key, 'home')) return result(chars, 0);
  if (isKey(key, 'end')) return result(chars, chars.length);
  if (isKey(key, 'backspace')) return cursor > 0 ? result([...chars.slice(0, cursor - 1), ...chars.slice(cursor)], cursor - 1) : result(chars, cursor);
  if (isKey(key, 'delete')) return result([...chars.slice(0, cursor), ...chars.slice(cursor + 1)], cursor);
  const char = typed(key);
  return char ? insertAt(state, char) : null;
}

/** The text with `text` typed at the cursor; its line breaks kept, its other control characters dropped. */
function insertAt(state: Editing, text: string): Editing {
  const chars = [...state.value];
  const cursor = Math.min(Math.max(0, state.cursor), chars.length);
  const typedChars = [...text.replace(/\r\n?/g, '\n').replace(CONTROL, '')];
  return { value: [...chars.slice(0, cursor), ...typedChars, ...chars.slice(cursor)].join(''), cursor: cursor + typedChars.length };
}

/**
 * The text and cursor of a field whose owner keeps the value. Keys that come faster than the owner draws again (a
 * burst read at once) build on each other, not on the value last drawn. When the owner changes the value itself
 * (cleared after sending), the cursor goes to its end.
 */
function useEditing(value: string, onChange: (value: string) => void) {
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
    edit: (next: Editing) => {
      const changed = next.value !== latest.current.value;
      latest.current = next;
      if (changed) {
        known.current = next.value;
        onChange(next.value);
      } else redraw();
    },
  };
}

/** The rows a text takes once wrapped at `room` columns, and the row and column of the cursor. */
export function layoutText(value: string, room: number, cursor: number): { rows: string[]; row: number; col: number } {
  const rows: string[] = [];
  let row = 0;
  let col = 0;
  let start = 0;
  for (const line of value.split('\n')) {
    const chars = [...line];
    const chunks: string[] = [];
    for (let i = 0; i < chars.length; i += room) chunks.push(chars.slice(i, i + room).join(''));
    if (!chunks.length) chunks.push('');
    const end = start + chars.length;
    if (cursor >= start && cursor <= end) {
      const at = cursor - start;
      // At the end of a line that fills its last row, the cursor starts a row of its own.
      if (Math.floor(at / room) >= chunks.length) chunks.push('');
      row = rows.length + Math.floor(at / room);
      col = at % room;
    }
    rows.push(...chunks);
    start = end + 1;
  }
  return { rows, row, col };
}

/** How many rows the composer takes for a text: one to five. */
export function composerRows(value: string, width: number): number {
  const room = Math.max(1, width - 2);
  return Math.min(COMPOSER_MAX_LINES, layoutText(value, room, [...value].length).rows.length);
}

export function Composer({ value, onChange, onSubmit, recall, placeholder, notice, busy = false, focused, width, lineBreak }: ComposerProps) {
  const { theme } = useUi();
  const editing = useEditing(value, onChange);
  useImperativeHandle(lineBreak, () => () => {
    if (!busy) editing.edit(insertAt(editing.current(), '\n'));
  });
  const cursor = editing.cursor;
  const active = focused && !busy;
  useKeys(active, (key) => {
    const now = editing.current();
    if (isKey(key, 'up') && now.value === '' && recall) {
      key.preventDefault();
      editing.edit({ value: recall, cursor: [...recall].length });
      return;
    }
    if (isEnter(key)) {
      key.preventDefault();
      if (now.value.trim()) onSubmit(now.value);
      return;
    }
    const next = editText(now, key);
    if (!next) return;
    key.preventDefault();
    editing.edit(next);
  });
  usePaste((event) => {
    if (!active || event.defaultPrevented) return;
    event.preventDefault();
    editing.edit(insertAt(editing.current(), decodePasteBytes(event.bytes)));
  });

  const room = Math.max(1, width - 2);
  const prompt = (row: number) => (row === 0 ? <T tone="accent">{'> '}</T> : '  ');
  if (busy || value === '') {
    const shown = busy ? (notice ?? '') : placeholder;
    return (
      <box width={width} height={1}>
        <T wrap="none">
          {prompt(0)}
          {active ? <T look={theme.selected}> </T> : null}
          <T tone="text-muted">{shown}</T>
        </T>
      </box>
    );
  }
  const { rows, row, col } = layoutText(value, room, cursor);
  const height = composerRows(value, width);
  const first = Math.min(Math.max(0, row - height + 1), Math.max(0, rows.length - height));
  return (
    <box flexDirection="column" width={width} height={height}>
      {rows.slice(first, first + height).map((text, i) => {
        const index = first + i;
        const chars = [...text.padEnd(room)];
        const here = focused && index === row;
        return (
          <T key={index} wrap="none">
            {prompt(index)}
            {here ? (
              <>
                {chars.slice(0, col).join('')}
                <T look={theme.selected}>{chars[col] ?? ' '}</T>
                {chars.slice(col + 1).join('')}
              </>
            ) : (
              text
            )}
          </T>
        );
      })}
    </box>
  );
}
