// Streaming text: text that arrives in pieces, with a ▍ mark at its end while it comes. It wraps at the width of
// its box.

import type { ColorName } from '../../theme/palette.js';
import { T, useUi } from '../../ui.js';
import { agentMarks } from '../marks.js';

export interface StreamingTextProps {
  text: string;
  /** More is coming: the mark shows at the end. */
  streaming?: boolean;
  tone?: ColorName;
}

export function StreamingText({ text, streaming = false, tone = 'text' }: StreamingTextProps) {
  const { sym } = useUi();
  return (
    <T tone={tone}>
      {text}
      {streaming ? <T tone="accent">{agentMarks(sym.ascii).streaming}</T> : null}
    </T>
  );
}
