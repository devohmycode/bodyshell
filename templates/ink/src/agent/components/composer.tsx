// Composer: the field where a message is written, after its prompt mark ">", with a placeholder while it is empty.
// It edits as the template's text field does (components/text-editing.ts) and grows from one line to five: Enter
// sends, Ctrl+J or Alt+Enter adds a line, ↑ in an empty composer brings back the last message sent. While the agent
// answers it takes no text, and says why when there is a reason to give (`notice`).

import { Box, useInput } from 'ink';
import { useImperativeHandle, type Ref } from 'react';
import { editText, useEditing } from '../../components/text-editing.js';
import { T } from '../../ui.js';

export const COMPOSER_MAX_LINES = 5;

export interface ComposerProps {
  /** Insert a line at the caret from an external action list. */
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
  const editing = useEditing(value, onChange);
  useImperativeHandle(lineBreak, () => () => {
    if (busy) return;
    const state = editing.current();
    const chars = [...state.value];
    chars.splice(state.cursor, 0, '\n');
    editing.edit({ value: chars.join(''), cursor: state.cursor + 1 });
  });
  const cursor = editing.cursor;
  useInput(
    (input, key) => {
      const now = editing.current();
      if (key.upArrow && now.value === '' && recall) {
        editing.edit({ value: recall, cursor: [...recall].length });
        return;
      }
      if (key.return && !key.meta) {
        if (now.value.trim()) onSubmit(now.value);
        return;
      }
      const next = editText(now, input, key, { multiline: true });
      if (next) editing.edit(next);
    },
    { isActive: focused && !busy },
  );

  const room = Math.max(1, width - 2);
  const prompt = (row: number) => (row === 0 ? <T tone="accent">{'> '}</T> : <T>{'  '}</T>);
  if (busy || value === '') {
    const shown = busy ? (notice ?? '') : placeholder;
    return (
      <Box width={width}>
        <T wrap="truncate-end">
          {prompt(0)}
          {focused && !busy ? <T inverse> </T> : null}
          <T tone="text-muted">{shown}</T>
        </T>
      </Box>
    );
  }
  const { rows, row, col } = layoutText(value, room, cursor);
  const height = composerRows(value, width);
  const first = Math.min(Math.max(0, row - height + 1), Math.max(0, rows.length - height));
  return (
    <Box flexDirection="column" width={width}>
      {rows.slice(first, first + height).map((text, i) => {
        const index = first + i;
        const chars = [...text.padEnd(room)];
        const here = focused && index === row;
        return (
          <T key={index} wrap="truncate-end">
            {prompt(index)}
            {here ? (
              <>
                {chars.slice(0, col).join('')}
                <T inverse>{chars[col] ?? ' '}</T>
                {chars.slice(col + 1).join('')}
              </>
            ) : (
              text
            )}
          </T>
        );
      })}
    </Box>
  );
}
