// A one-line text field. With the focus it takes every printable key (so q and the digits type, they do not quit or
// change page); ← → Home End move the cursor, Backspace and Delete erase, Enter submits.

import { Box, useInput } from 'ink';
import { T, useUi } from '../ui.js';
import { editText, useEditing } from './text-editing.js';

export interface TextFieldProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: (value: string) => void;
  placeholder?: string;
  focused: boolean;
  width: number;
}

export function TextField({ value, onChange, onSubmit, placeholder = '', focused, width }: TextFieldProps) {
  const { theme } = useUi();
  const chars = [...value];
  const editing = useEditing(value, onChange);
  const cursor = editing.cursor;
  useInput(
    (input, key) => {
      if (key.return) {
        onSubmit?.(editing.current().value);
        return;
      }
      const next = editText(editing.current(), input, key);
      if (next) editing.edit(next);
    },
    { isActive: focused },
  );

  // The columns between the two margins show the part of the text around the cursor.
  const room = Math.max(1, width - 2);
  const start = Math.max(0, cursor - room + 1);
  const line = [...chars.slice(start, start + room).join('').padEnd(room)];
  const at = cursor - start;
  const field = theme.depth === 'truecolor' || theme.depth === '256' ? { backgroundColor: theme.color.surface } : { underline: true };
  return (
    <Box width={width}>
      <T look={field}>
        {' '}
        {chars.length === 0 && !focused ? (
          <T tone="text-muted" look={field}>
            {placeholder.slice(0, room).padEnd(room)}
          </T>
        ) : (
          <>
            {line.slice(0, at).join('')}
            <T look={{ ...field, inverse: focused }}>{line[at]}</T>
            {line.slice(at + 1).join('')}
          </>
        )}{' '}
      </T>
    </Box>
  );
}
