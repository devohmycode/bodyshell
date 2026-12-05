// A one-line text field, on OpenTUI's own input: with the focus it takes every printable key (so q and the digits
// type, they do not quit or change page); ← → Home End move the cursor, Backspace and Delete erase, Enter submits,
// and a paste goes in whole. In truecolor and 256 colours the cursor is the terminal's own, in the accent colour.
// OpenTUI always gives that cursor a colour, so in 16 colours and without colour, where the app keeps to the
// terminal's own, the field draws its cursor itself: the cell under it in reverse video.

import type { InputRenderable } from '@opentui/core';
import { useCallback, useEffect, useRef, useState } from 'react';
import { INVERSE, UNDERLINE } from '../theme/palette.ts';
import { useUi } from '../ui.tsx';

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
  // On surface where the terminal has the colours for it, underlined otherwise.
  const rich = theme.depth === 'truecolor' || theme.depth === '256';
  const background = rich ? theme.color.surface : theme.color.background;
  const input = useRef<InputRenderable>(null);

  // Where the cursor is in the field, and the character under it, for the cursor the field draws itself.
  const [cursor, setCursor] = useState({ column: 0, under: ' ' });
  const follow = useCallback(() => {
    const field = input.current;
    if (!field || field.isDestroyed) return;
    const { visualCol, logicalCol } = field.visualCursor;
    const under = [...field.value][logicalCol] ?? ' ';
    setCursor((now) => (now.column === visualCol && now.under === under ? now : { column: visualCol, under }));
  }, []);
  useEffect(follow, [follow, value, focused]);

  return (
    <box flexDirection="row" width={width} paddingX={1} backgroundColor={background}>
      <input
        ref={input}
        width={Math.max(1, width - 2)}
        value={value}
        placeholder={placeholder}
        focused={focused}
        onInput={onChange}
        onSubmit={(submitted) => onSubmit?.(submitted)}
        onCursorChange={follow}
        showCursor={rich}
        textColor={theme.color.text}
        focusedTextColor={theme.color.text}
        backgroundColor={background}
        focusedBackgroundColor={background}
        placeholderColor={theme.color['text-muted']}
        cursorColor={theme.color.accent}
        attributes={rich ? 0 : UNDERLINE}
      />
      {focused && !rich ? (
        <box position="absolute" left={1 + cursor.column} top={0}>
          <text fg={theme.color.text} bg={background} attributes={INVERSE}>
            {cursor.under}
          </text>
        </box>
      ) : null}
    </box>
  );
}
