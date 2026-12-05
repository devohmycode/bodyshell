// A table: a header, a rule, then rows; ↑↓ (or k j), Home and End move the selected row, Enter or Space chooses it.

import { Box, useInput } from 'ink';
import type { ColorName } from '../theme/palette.js';
import { fit } from '../theme/symbols.js';
import { T, useUi } from '../ui.js';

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
  useInput(
    (input, key) => {
      if (key.upArrow || input === 'k') onChange(Math.max(0, selected - 1));
      else if (key.downArrow || input === 'j') onChange(Math.min(last, selected + 1));
      else if (key.home) onChange(0);
      else if (key.end) onChange(last);
      else if (key.return || input === ' ') onSubmit?.(selected);
    },
    { isActive: focused },
  );
  const cell = (text: string, column: Column) => {
    const shown = fit(text, column.width, sym.ellipsis);
    return column.align === 'right' ? shown.padStart(column.width) : shown.padEnd(column.width);
  };
  const width = columns.reduce((sum, c) => sum + c.width, 0) + GAP * (columns.length - 1) + 2;
  const gap = ' '.repeat(GAP);
  return (
    <Box flexDirection="column" width={width}>
      <T tone="text-muted" bold>
        {'  '}
        {columns.map((c) => cell(c.title, c)).join(gap)}
      </T>
      <T tone="border">{sym.box.horizontal.repeat(width)}</T>
      {rows.map((row, index) => {
        const isSelected = index === selected;
        const look = isSelected ? (focused ? theme.selected : theme.selectedIdle) : undefined;
        return (
          <T key={index} look={look} wrap="truncate-end">
            {isSelected ? sym.pointer : ' '}{' '}
            {columns.map((c, i) => (
              <T key={i} tone={row.tones?.[i] ?? 'text'} look={look}>
                {cell(row.cells[i] ?? '', c)}
                {i < columns.length - 1 ? gap : ''}
              </T>
            ))}
          </T>
        );
      })}
    </Box>
  );
}
