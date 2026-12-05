// Helpers the Agent page's components share: cutting a block to a number of lines, the label that counts the rest,
// the way durations and token counts are written, and finding the code blocks in an answer.

import type { Translate } from '../i18n/index.js';
import type { Language } from '../terminal.js';

/** A tool's result shows twelve lines at most, then how many more there are. */
export const MAX_RESULT_LINES = 12;

/** The first `max` lines, and how many are left out. */
export function firstLines<T>(lines: readonly T[], max: number | undefined): { shown: readonly T[]; hidden: number } {
  if (max === undefined || lines.length <= max) return { shown: lines, hidden: 0 };
  return { shown: lines.slice(0, max), hidden: lines.length - max };
}

/** "… 8 more lines". */
export function moreLines(t: Translate, ellipsis: string, count: number): string {
  return count === 1 ? t('agent.moreLine', { ellipsis }) : t('agent.moreLines', { ellipsis, count });
}

/** A duration in seconds, one decimal under ten seconds: "0.2 s", "3.4 s", "12 s". */
export function formatSeconds(t: Translate, language: Language, seconds: number): string {
  const digits = seconds < 10 ? 1 : 0;
  const n = new Intl.NumberFormat(language, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(seconds);
  return t('agent.seconds', { n });
}

/** A count of tokens, in thousands above a thousand: "950", "12.4k", "200k". */
export function formatTokens(language: Language, tokens: number): string {
  if (tokens < 1000) return new Intl.NumberFormat(language).format(tokens);
  return `${new Intl.NumberFormat(language, { maximumFractionDigits: 1 }).format(tokens / 1000)}k`;
}

export type Segment = { kind: 'text'; text: string } | { kind: 'code'; language: string; text: string; closed: boolean };

/**
 * The parts of an answer: its text, and the code between ``` fences (with the language named after the opening
 * one). Nothing else of Markdown is read. A fence still open is code that is still arriving.
 */
export function splitFences(text: string): Segment[] {
  const out: Segment[] = [];
  let prose: string[] = [];
  let code: { language: string; lines: string[] } | null = null;
  const flush = () => {
    const joined = prose.join('\n').replace(/^\n+|\n+$/g, '');
    if (joined) out.push({ kind: 'text', text: joined });
    prose = [];
  };
  for (const line of text.split('\n')) {
    const fence = /^```\s*([\w#+.-]*)\s*$/.exec(line);
    if (fence) {
      if (code) {
        out.push({ kind: 'code', language: code.language, text: code.lines.join('\n'), closed: true });
        code = null;
      } else {
        flush();
        code = { language: fence[1] ?? '', lines: [] };
      }
      continue;
    }
    if (code) code.lines.push(line);
    else prose.push(line);
  }
  if (code) out.push({ kind: 'code', language: code.language, text: code.lines.join('\n'), closed: false });
  else flush();
  return out;
}
