// A table: a header, a rule, then rows; ↑↓ (or k j), Home and End move the selected row, Enter or Space chooses it;
// a click selects the row under the pointer.

import { isDown, isKey, isPress, isUp, useKeys } from '../keys.ts';
import type { ColorName } from '../theme/palette.ts';
import { fit } from '../theme/symbols.ts';
import { T, useUi } from '../ui.tsx';

export interface Column {
  title: string;
  width: number;
  align?: 'left' | 'right';
}

export interface Row {
  cells: readonly string[];
  /** A colour for each cell, text when left out. */
  tones?: readonly (ColorName | undefined)[];
}

export interface TableProps {
  columns: readonly Column[];
  rows: readonly Row[];
  selected: number;
  onChange: (index: number) => void;
  onSubmit?: (index: number) => void;
  focused: boolean;
}

const GAP = 2;

export function Table({ columns, rows, selected, onChange, onSubmit, focused }: TableProps) {
  const { theme, sym } = useUi();
  const last = rows.length - 1;
  useKeys(focused, (key) => {
    if (isUp(key)) onChange(Math.max(0, selected - 1));
    else if (isDown(key)) onChange(Math.min(last, selected + 1));
    else if (isKey(key, 'home')) onChange(0);
    else if (isKey(key, 'end')) onChange(last);
    else if (isPress(key)) onSubmit?.(selected);
  });
  const cell = (text: string, column: Column) => {
    const shown = fit(text, column.width, sym.ellipsis);
    return column.align === 'right' ? shown.padStart(column.width) : shown.padEnd(column.width);
  };
  const width = columns.reduce((sum, c) => sum + c.width, 0) + GAP * (columns.length - 1) + 2;
  const gap = ' '.repeat(GAP);
  return (
    <box flexDirection="column" width={width}>
      <T tone="text-muted" bold wrap="none">
        {`  ${columns.map((c) => cell(c.title, c)).join(gap)}`}
      </T>
      <T tone="border" wrap="none">
        {sym.box.horizontal.repeat(width)}
      </T>
      {rows.map((row, index) => {
        const isSelected = index === selected;
        const look = isSelected ? (focused ? theme.selected : theme.selectedIdle) : undefined;
        return (
          <T key={index} look={look} wrap="none" onMouseDown={() => onChange(index)}>
            {`${isSelected ? sym.pointer : ' '} `}
            {columns.map((c, i) => (
              <T key={i} tone={row.tones?.[i] ?? 'text'} look={look}>
                {`${cell(row.cells[i] ?? '', c)}${i < columns.length - 1 ? gap : ''}`}
              </T>
            ))}
          </T>
        );
      })}
    </box>
  );
}
