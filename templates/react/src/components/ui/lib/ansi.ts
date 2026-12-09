// Reads the colour codes a command writes to a terminal ("\x1b[31m…") and
// cuts its output into runs of one style. Only colours, bold and dim are
// kept; every other escape sequence is dropped.

export type AnsiColor = "red" | "green" | "yellow" | "blue" | "magenta" | "cyan" | "gray";

export interface AnsiRun {
  readonly text: string;
  readonly color?: AnsiColor;
  readonly bold?: boolean;
  readonly dim?: boolean;
}

const COLORS: Readonly<Record<number, AnsiColor | undefined>> = {
  30: "gray",
  31: "red",
  32: "green",
  33: "yellow",
  34: "blue",
  35: "magenta",
  36: "cyan",
  37: undefined,
  90: "gray",
  91: "red",
  92: "green",
  93: "yellow",
  94: "blue",
  95: "magenta",
  96: "cyan",
  97: undefined,
};

// A colour code ("m") is captured; any other control sequence is matched to be skipped.
// oxlint-disable-next-line no-control-regex -- terminal sequences start with control characters.
const SEQUENCE = /\x1b\[([0-9;]*)m|\x1b\[[0-9;?]*[A-Za-z]|\x1b\][^\x07]*\x07/g;

export function parseAnsi(output: string): ReadonlyArray<AnsiRun> {
  const runs: Array<AnsiRun> = [];
  let color: AnsiColor | undefined;
  let bold = false;
  let dim = false;
  let from = 0;
  const push = (text: string): void => {
    if (text === "") return;
    runs.push({
      text,
      ...(color === undefined ? {} : { color }),
      ...(bold ? { bold } : {}),
      ...(dim ? { dim } : {}),
    });
  };
  for (const match of output.matchAll(SEQUENCE)) {
    push(output.slice(from, match.index));
    from = match.index + match[0].length;
    const codes = match[1];
    if (codes === undefined) continue;
    for (const part of codes === "" ? ["0"] : codes.split(";")) {
      const code = Number(part);
      if (code === 0) {
        color = undefined;
        bold = false;
        dim = false;
      } else if (code === 1) bold = true;
      else if (code === 2) dim = true;
      else if (code === 22) {
        bold = false;
        dim = false;
      } else if (code === 39) color = undefined;
      else if (code in COLORS) color = COLORS[code];
    }
  }
  push(output.slice(from));
  return runs;
}

/** The output without any escape sequence, as it is copied. */
export const stripAnsi = (output: string): string => output.replace(SEQUENCE, "");
