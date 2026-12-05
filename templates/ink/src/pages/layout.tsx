// Layout pieces the pages share: a labelled row and the way a path is shown.

import { Box } from 'ink';
import { homedir } from 'node:os';
import type { ReactNode } from 'react';
import type { ColorName } from '../theme/palette.js';
import { T, useUi } from '../ui.js';

/** A path with the home folder written ~. */
export function homeRelative(path: string, home: string = homedir()): string {
  return home && path.startsWith(home) ? `~${path.slice(home.length)}` : path;
}

interface LabelRowProps {
  label: string;
  labelWidth: number;
  focused?: boolean;
  /** A line under the row, indented. */
  hint?: string | undefined;
  hintTone?: ColorName;
  children?: ReactNode;
}

/** A label in a column of its own, what it labels beside it, and an optional hint below. */
export function LabelRow({ label, labelWidth, focused = false, hint, hintTone = 'text-muted', children }: LabelRowProps) {
  const { theme } = useUi();
  return (
    <Box flexDirection="column">
      <Box>
        <Box width={labelWidth} flexShrink={0}>
          <T look={focused ? { ...theme.accent, bold: true } : undefined}>{label}</T>
        </Box>
        <Box flexGrow={1}>{children}</Box>
      </Box>
      {hint ? (
        <Box paddingLeft={2}>
          <T tone={hintTone}>{hint}</T>
        </Box>
      ) : null}
    </Box>
  );
}
