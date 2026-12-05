// Code block: code with the name of its language above it and line numbers. A line longer than the width is cut
// with an ellipsis (nothing scrolls sideways); `maxLines` shows the first lines and says how many more there are.

import { Box } from 'ink';
import { fit } from '../../theme/symbols.js';
import { T, useUi } from '../../ui.js';
import { firstLines, moreLines } from '../lines.js';
import { agentMarks } from '../marks.js';

export interface CodeBlockProps {
  /** The language's name, shown above; nothing when empty. */
  language: string;
  code: string;
  width: number;
  /** The code is still arriving: the mark ends its last line. */
  streaming?: boolean;
  maxLines?: number | undefined;
}

export function CodeBlock({ language, code, width, streaming = false, maxLines }: CodeBlockProps) {
  const { sym, t } = useUi();
  const all = code.replace(/\t/g, '    ').split('\n');
  if (!streaming && all.length > 1 && all.at(-1) === '') all.pop();
  const { shown, hidden } = firstLines(all, maxLines);
  const numberWidth = String(shown.length).length;
  const room = Math.max(1, width - numberWidth - 2);
  const mark = agentMarks(sym.ascii).streaming;
  return (
    <Box flexDirection="column" width={width}>
      {language ? <T tone="text-muted">{fit(language, width, sym.ellipsis)}</T> : null}
      {shown.map((line, i) => {
        const last = streaming && i === shown.length - 1 && hidden === 0;
        return (
          <T key={i} wrap="truncate-end">
            <T tone="text-muted">{String(i + 1).padStart(numberWidth)}</T>
            {'  '}
            {fit(line, last ? room - 1 : room, sym.ellipsis)}
            {last ? <T tone="accent">{mark}</T> : null}
          </T>
        );
      })}
      {hidden ? <T tone="text-muted">{moreLines(t, sym.ellipsis, hidden)}</T> : null}
    </Box>
  );
}
