// Diff: a change to a file: its path and its counts (+2 -1), then the lines with their numbers, + for an added line
// and - for a removed one. The signs carry the meaning, so it reads the same without colour. A line longer than the
// width is cut with an ellipsis.

import type { ColorName } from '../../theme/palette.ts';
import { fit, widthOf } from '../../theme/symbols.ts';
import { T, useUi } from '../../ui.tsx';
import { diffCounts, type DiffData, type DiffLine } from '../events.ts';
import { firstLines, moreLines } from '../lines.ts';

export interface DiffProps {
  diff: DiffData;
  width: number;
  /** Whether the header carries the counts; a tool call shows them on its own line instead. */
  counts?: boolean;
  maxLines?: number | undefined;
}

const SIGN: Readonly<Record<DiffLine['kind'], string>> = { context: ' ', add: '+', remove: '-' };
const TONE: Readonly<Record<DiffLine['kind'], ColorName>> = { context: 'text', add: 'success', remove: 'danger' };

export function Diff({ diff, width, counts = true, maxLines }: DiffProps) {
  const { sym, t } = useUi();
  const { added, removed, text } = diffCounts(diff);
  const { shown, hidden } = firstLines(diff.lines, maxLines);
  const numberWidth = Math.max(1, ...shown.map((l) => String(l.number).length));
  const room = Math.max(1, width - numberWidth - 3);
  const tail = counts ? `  ${text}` : '';
  return (
    <box flexDirection="column" width={width}>
      <T wrap="none">
        {fit(diff.path, Math.max(1, width - widthOf(tail)), sym.ellipsis)}
        {counts ? (
          <>
            {'  '}
            <T tone="success">{`+${added}`}</T> <T tone="danger">{`-${removed}`}</T>
          </>
        ) : null}
      </T>
      {shown.map((line, i) => (
        <T key={i} tone={TONE[line.kind]} wrap="none">
          <T tone="text-muted">{String(line.number).padStart(numberWidth)}</T>
          {` ${SIGN[line.kind]} ${fit(line.text, room, sym.ellipsis)}`}
        </T>
      ))}
      {hidden ? (
        <T tone="text-muted" wrap="none">
          {moreLines(t, sym.ellipsis, hidden)}
        </T>
      ) : null}
    </box>
  );
}
