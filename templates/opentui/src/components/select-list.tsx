// A selectable list: ↑↓ (or k j), Home and End move the selection, Enter or Space chooses the row; a click selects
// the row under the pointer.

import { isDown, isKey, isPress, isUp, useKeys } from '../keys.ts';
import { fit } from '../theme/symbols.ts';
import { T, useUi } from '../ui.tsx';

export interface SelectListProps {
  items: readonly string[];
  selected: number;
  onChange: (index: number) => void;
  onSubmit?: (index: number) => void;
  focused: boolean;
  width: number;
  /** Rows shown at once; a longer list scrolls with the selection. */
  height?: number;
}

export function SelectList({ items, selected, onChange, onSubmit, focused, width, height = items.length }: SelectListProps) {
  const { theme, sym } = useUi();
  const last = items.length - 1;
  useKeys(focused, (key) => {
    if (isUp(key)) onChange(Math.max(0, selected - 1));
    else if (isDown(key)) onChange(Math.min(last, selected + 1));
    else if (isKey(key, 'home')) onChange(0);
    else if (isKey(key, 'end')) onChange(last);
    else if (isPress(key)) onSubmit?.(selected);
  });
  const rows = Math.min(height, items.length);
  const start = Math.min(Math.max(0, selected - rows + 1), Math.max(0, items.length - rows));
  return (
    <box flexDirection="column" width={width}>
      {items.slice(start, start + rows).map((item, offset) => {
        const index = start + offset;
        const isSelected = index === selected;
        const text = fit(`${isSelected ? sym.pointer : ' '} ${item}`, width, sym.ellipsis).padEnd(width);
        return (
          <T key={index} look={isSelected ? (focused ? theme.selected : theme.selectedIdle) : undefined} wrap="none" onMouseDown={() => onChange(index)}>
            {text}
          </T>
        );
      })}
    </box>
  );
}
