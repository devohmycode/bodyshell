// The header: the app's mark and name, the page on screen, and on the right what matters at a glance.

import { Box } from 'ink';
import { APP_MARK, APP_NAME } from '../app-info.js';
import { T, useUi } from '../ui.js';

export function Header({ columns, page, status }: { columns: number; page: string; status: readonly string[] }) {
  const { theme, sym } = useUi();
  return (
    <Box width={columns} paddingX={1} justifyContent="space-between" flexShrink={0}>
      <T wrap="truncate-end">
        <T look={{ ...theme.accent, bold: true }}>{APP_MARK}</T> <T bold>{APP_NAME}</T>
        <T tone="text-muted">{`  ${sym.separator}  `}</T>
        {page}
      </T>
      <T tone="text-muted" wrap="truncate-start">
        {status.join(` ${sym.dot} `)}
      </T>
    </Box>
  );
}
