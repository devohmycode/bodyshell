// Tool call: one line with the mark of its state, the tool's name, a summary of its arguments and, on the right, the
// answer its approval got and its duration. Unfolded: its arguments and its result (a text, a diff or code), twelve
// lines at most, then how many more. A line too long for the width is cut with an ellipsis.

import type { ColorName } from '../../theme/palette.ts';
import { fit, widthOf } from '../../theme/symbols.ts';
import { T, useUi } from '../../ui.tsx';
import { diffCounts, type Decision, type TaskState, type ToolResult } from '../events.ts';
import { firstLines, formatSeconds, MAX_RESULT_LINES, moreLines } from '../lines.ts';
import { agentMarks, STATE_TONE } from '../marks.ts';
import { CodeBlock } from './code-block.tsx';
import { Diff } from './diff.tsx';

export interface ToolCallProps {
  name: string;
  summary: string;
  state: TaskState;
  /** How long it ran, shown once it is done or failed. */
  seconds?: number | undefined;
  /** The answer its approval got, shown as a note. */
  answer?: Decision | null | undefined;
  args?: string | undefined;
  result?: ToolResult | undefined;
  open?: boolean;
  /** Chosen in the focused conversation: the line is highlighted. */
  selected?: boolean;
  width: number;
}

const NOTE = { once: 'agent.allowedOnce', always: 'agent.alwaysAllowed', deny: 'agent.denied' } as const;

/** Pieces of a line in their colours, cut together to a width with one ellipsis. */
function cut(pieces: readonly [string, ColorName][], width: number, ellipsis: string, elastic: number): [string, ColorName][] {
  const total = pieces.reduce((n, [text]) => n + widthOf(text), 0);
  if (total <= width) return [...pieces];
  // The summary gives way first, so that the counts after it stay whole.
  const over = total - width;
  const stretch = pieces[elastic];
  if (stretch && widthOf(stretch[0]) - over >= widthOf(ellipsis) + 4) {
    return pieces.map((piece, i): [string, ColorName] => (i === elastic ? [fit(piece[0], widthOf(piece[0]) - over, ellipsis), piece[1]] : piece));
  }
  const out: [string, ColorName][] = [];
  let room = Math.max(0, width - widthOf(ellipsis));
  for (const [text, tone] of pieces) {
    if (room <= 0) break;
    const chars = [...text];
    out.push([chars.slice(0, room).join(''), tone]);
    room -= Math.min(room, chars.length);
  }
  out.push([ellipsis, out.at(-1)?.[1] ?? 'text']);
  return out;
}

function ResultLines({ text, width }: { text: string; width: number }) {
  const { sym, t } = useUi();
  const { shown, hidden } = firstLines(text.split('\n'), MAX_RESULT_LINES);
  return (
    <box flexDirection="column" width={width}>
      {shown.map((line, i) => (
        <T key={i} wrap="none">
          {fit(line, width, sym.ellipsis)}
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

export function ToolCall({ name, summary, state, seconds, answer, args, result, open = false, selected = false, width }: ToolCallProps) {
  const { theme, sym, t, language } = useUi();
  const marks = agentMarks(sym.ascii);
  const counts = result?.kind === 'diff' ? diffCounts(result.diff) : null;
  const right = [answer ? t(NOTE[answer]) : '', (state === 'done' || state === 'failed') && seconds !== undefined ? formatSeconds(t, language, seconds) : '']
    .filter(Boolean)
    .join(` ${sym.dot} `);
  const pieces: [string, ColorName][] = [
    [marks.state[state], STATE_TONE[state]],
    [' ', 'text'],
    [name, 'text'],
    [summary ? `  ${summary}` : '', 'text'],
    ...(counts ? ([['  ', 'text'], [`+${counts.added}`, 'success'], [' ', 'text'], [`-${counts.removed}`, 'danger']] as [string, ColorName][]) : []),
  ];
  const left = cut(pieces, Math.max(1, width - (right ? widthOf(right) + 1 : 0)), sym.ellipsis, 3);
  const gap = Math.max(right ? 1 : 0, width - left.reduce((n, [text]) => n + widthOf(text), 0) - widthOf(right));
  const look = selected ? theme.selected : undefined;
  const inner = Math.max(1, width - 4);
  return (
    <box flexDirection="column" width={width}>
      <T look={look} wrap="none">
        {left.map(([text, tone], i) => (
          <T key={i} tone={tone} look={look}>
            {text}
          </T>
        ))}
        {' '.repeat(gap)}
        <T tone="text-muted" look={look}>
          {right}
        </T>
      </T>
      {open ? (
        <box flexDirection="column" paddingLeft={4}>
          {args ? (
            <T tone="text-muted" wrap="none">
              {fit(args, inner, sym.ellipsis)}
            </T>
          ) : null}
          {result?.kind === 'text' ? <ResultLines text={result.text} width={inner} /> : null}
          {result?.kind === 'diff' ? <Diff diff={result.diff} width={inner} counts={false} maxLines={MAX_RESULT_LINES} /> : null}
          {result?.kind === 'code' ? <CodeBlock language={result.code.language} code={result.code.text} width={inner} maxLines={MAX_RESULT_LINES} /> : null}
        </box>
      ) : null}
    </box>
  );
}
