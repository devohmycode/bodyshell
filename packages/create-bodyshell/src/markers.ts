// Code markers keep a template whole and compilable while saying which module owns a block:
//
//   // @bodyshell:if agents            (any comment syntax: //, #, --, <!-- -->, {/* */})
//   ...lines kept only when the condition holds...
//   // @bodyshell:else
//   ...lines kept otherwise...
//   // @bodyshell:end
//
// A condition may name a component, `@bodyshell:if component:<name>`: the block stays when the project keeps that
// component, through its module or one by one with `add`. Shared files (a module list, a manifest of crates, a
// translation file) mark this way what each component brings to them.
//
// Marker lines are always removed from the generated project. Blocks may nest. The lines that mark
// a component's example in the gallery (`@bodyshell-example <component>` … `@bodyshell-example-end`,
// see examples.ts) are removed too.

import { TemplateError } from './errors.js';
import { evaluate } from './expr.js';

const IF = /@bodyshell:if\s+(.+?)\s*(?:-->|\*\/\s*\}?|\*\/)?\s*$/;
const ELSE = /@bodyshell:else\b/;
const END = /@bodyshell:end\b/;
const EXAMPLE = /@bodyshell-example(?:-end\b|\s)/;
const ANY = /@bodyshell:(if|else|end)\b|@bodyshell-example(?:-end\b|\s)/;

export class MarkerError extends TemplateError {}

/** Applies the markers of one file. Returns null when the file has none. */
export function applyMarkers(text: string, selected: ReadonlySet<string>, file = '<text>'): string | null {
  if (!ANY.test(text)) return null;
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const keep = keptLines(text, selected, file);
  return text
    .split(/\r?\n/)
    .filter((_, i) => keep[i])
    .join(eol);
}

/** For each line of a text, whether a project with these modules keeps it; marker lines never stay. */
export function keptLines(text: string, selected: ReadonlySet<string>, file = '<text>'): boolean[] {
  const lines = text.split(/\r?\n/);
  const out: boolean[] = [];
  // Each frame: whether its branch is kept, and whether the parent keeps anything at all.
  const stack: { keep: boolean; parentKeeps: boolean; cond: boolean; line: number; inElse: boolean }[] = [];
  const keeping = () => stack.every((f) => f.keep);

  lines.forEach((line, index) => {
    const lineNo = index + 1;
    if (EXAMPLE.test(line)) {
      out.push(false);
      return;
    }
    const ifMatch = IF.exec(line);
    if (ifMatch && /@bodyshell:if\s/.test(line)) {
      let cond: boolean;
      try {
        cond = evaluate(ifMatch[1]!, selected);
      } catch (e) {
        throw new MarkerError(`${file}:${lineNo}: ${(e as Error).message} (a marker must be alone on its line, inside a comment)`);
      }
      stack.push({ keep: cond, parentKeeps: keeping(), cond, line: lineNo, inElse: false });
      out.push(false);
      return;
    }
    if (ELSE.test(line)) {
      const frame = stack.at(-1);
      if (!frame || frame.inElse) throw new MarkerError(`${file}:${lineNo}: @bodyshell:else without a matching @bodyshell:if`);
      frame.inElse = true;
      frame.keep = !frame.cond;
      out.push(false);
      return;
    }
    if (END.test(line)) {
      if (!stack.pop()) throw new MarkerError(`${file}:${lineNo}: @bodyshell:end without a matching @bodyshell:if`);
      out.push(false);
      return;
    }
    out.push(keeping());
  });

  if (stack.length) throw new MarkerError(`${file}:${stack.at(-1)!.line}: @bodyshell:if is never closed`);
  return out;
}

/** Every condition used by markers in a text, for manifest checks. */
export function markerConditions(text: string): string[] {
  const found: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const m = IF.exec(line);
    if (m && /@bodyshell:if\s/.test(line)) found.push(m[1]!);
  }
  return found;
}
