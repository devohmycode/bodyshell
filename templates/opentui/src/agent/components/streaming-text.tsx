// Streaming text: text that arrives in pieces, with a ▍ mark at its end while it comes. Given a width, it breaks its
// lines at spaces there, the mark glued to the last word so that it wraps with it.

import type { ColorName } from '../../theme/palette.ts';
import { wrapWords } from '../../theme/symbols.ts';
import { T, useUi } from '../../ui.tsx';
import { agentMarks } from '../marks.ts';

export interface StreamingTextProps {
  text: string;
  /** More is coming: the mark shows at the end. */
  streaming?: boolean;
  tone?: ColorName;
  /** The columns the text has; OpenTUI wraps it where it stands when it is left out. */
  width?: number | undefined;
}

export function StreamingText({ text, streaming = false, tone = 'text', width }: StreamingTextProps) {
  const { sym } = useUi();
  const mark = streaming ? agentMarks(sym.ascii).streaming : '';
  const whole = width === undefined ? text + mark : wrapWords(text + mark, width).join('\n');
  const body = mark ? [...whole].slice(0, -[...mark].length).join('') : whole;
  return (
    <T tone={tone} wrap={width === undefined ? 'word' : 'none'}>
      {body}
      {mark ? <T tone="accent">{mark}</T> : null}
    </T>
  );
}
