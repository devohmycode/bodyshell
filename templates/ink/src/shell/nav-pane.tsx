// The navigation pane: the pages, the current one marked with the pointer and the accent colour. With the focus,
// the row under the cursor is highlighted; Enter opens it.

import { Box } from 'ink';
import { fit } from '../theme/symbols.js';
import { Frame, T, useUi } from '../ui.js';

interface NavPaneProps {
  width: number;
  height: number;
  titles: readonly string[];
  current: number;
  cursor: number;
  focused: boolean;
}

export function NavPane({ width, height, titles, current, cursor, focused }: NavPaneProps) {
  const { theme, sym, t } = useUi();
  const inner = Math.max(0, width - 4);
  return (
    <Frame variant="panel" title={t('shell.pages')} width={width} height={height} tone={focused ? 'accent' : 'border'}>
      <Box flexDirection="column" paddingTop={1}>
        {titles.map((title, i) => {
          const isCurrent = i === current;
          const text = fit(`${isCurrent ? sym.pointer : ' '} ${title}`, inner, sym.ellipsis).padEnd(inner);
          const look = focused && i === cursor ? theme.selected : isCurrent ? { ...theme.accent, bold: true } : undefined;
          return (
            <T key={i} look={look} wrap="truncate-end">
              {text}
            </T>
          );
        })}
      </Box>
    </Frame>
  );
}
