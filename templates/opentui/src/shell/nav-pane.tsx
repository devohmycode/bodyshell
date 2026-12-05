// The navigation pane: the pages, the current one marked with the pointer and the accent colour. With the focus,
// the row under the cursor is highlighted; Enter opens it, and so does a click.

import { fit } from '../theme/symbols.ts';
import { Frame, T, useUi } from '../ui.tsx';

interface NavPaneProps {
  width: number;
  height: number;
  titles: readonly string[];
  current: number;
  cursor: number;
  focused: boolean;
  onOpen: (index: number) => void;
}

export function NavPane({ width, height, titles, current, cursor, focused, onOpen }: NavPaneProps) {
  const { theme, sym, t } = useUi();
  const inner = Math.max(0, width - 4);
  return (
    <Frame variant="panel" title={t('shell.pages')} width={width} height={height} tone={focused ? 'accent' : 'border'}>
      <box flexDirection="column" paddingTop={1}>
        {titles.map((title, i) => {
          const isCurrent = i === current;
          const underCursor = focused && i === cursor;
          const text = fit(`${isCurrent ? sym.pointer : ' '} ${title}`, inner, sym.ellipsis).padEnd(inner);
          return (
            <T key={i} look={underCursor ? theme.selected : isCurrent ? theme.accent : undefined} bold={isCurrent && !underCursor} wrap="none" onMouseDown={() => onOpen(i)}>
              {text}
            </T>
          );
        })}
      </box>
    </Frame>
  );
}
