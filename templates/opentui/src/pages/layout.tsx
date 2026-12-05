// Layout pieces the pages share: a labelled row and the way a path is shown.

import { homedir } from 'node:os';
import type { ReactNode } from 'react';
import type { ColorName } from '../theme/palette.ts';
import { T, useUi } from '../ui.tsx';

/** A path with the home folder written ~. */
export function homeRelative(path: string, home: string = homedir()): string {
  return home && path.startsWith(home) ? `~${path.slice(home.length)}` : path;
}

interface LabelRowProps {
  label: string;
  labelWidth: number;
  /** The columns the row has in all, label included. */
  width: number;
  focused?: boolean;
  /** A line under the row, indented. */
  hint?: string | undefined;
  hintTone?: ColorName;
  children?: ReactNode;
}

/** A label in a column of its own, what it labels beside it, and an optional hint below. */
export function LabelRow({ label, labelWidth, width, focused = false, hint, hintTone = 'text-muted', children }: LabelRowProps) {
  const { theme } = useUi();
  return (
    <box flexDirection="column" width={width}>
      <box flexDirection="row">
        <box width={labelWidth} flexShrink={0}>
          <T look={focused ? theme.accent : undefined} bold={focused} width={Math.max(1, labelWidth - 1)}>
            {label}
          </T>
        </box>
        <box flexDirection="column" width={Math.max(1, width - labelWidth)} flexShrink={0}>
          {children}
        </box>
      </box>
      {hint ? (
        <box paddingLeft={2}>
          <T tone={hintTone} width={Math.max(1, width - 2)}>
            {hint}
          </T>
        </box>
      ) : null}
    </box>
  );
}
