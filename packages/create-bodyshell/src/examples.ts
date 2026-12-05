// Examples: the blocks of a template's gallery that show a component, between two marker lines
// (in the file's own comment syntax, as for module markers):
//
//   {/* @bodyshell-example code-block */}
//   <CodeBlock code={sample} language="ts" labels={labels.code} />
//   {/* @bodyshell-example-end */}
//
// A block may name several components, and blocks may nest. The gallery is built with every profile
// that keeps it, so an example compiles and runs. The registry puts each component's examples on its
// page and in its item; `check` wants one for every component once a manifest lists its gallery.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { TemplateError } from './errors.js';
import { matches } from './glob.js';
import type { Manifest } from './manifest.js';
import { keptLines } from './markers.js';

export interface Example {
  /** The gallery file, relative to the template. */
  file: string;
  /** The line of the first line of code, counted from 1. */
  line: number;
  code: string;
}

export class ExampleError extends TemplateError {}

const START = /@bodyshell-example\s+([a-z][a-z0-9-]*(?:[\s,]+[a-z][a-z0-9-]*)*)/;
const END = /@bodyshell-example-end\b/;

/** Removes the indentation every non-blank line shares, and the blank lines around. */
function dedent(lines: string[]): string {
  const kept = [...lines];
  while (kept.length && !kept[0]!.trim()) kept.shift();
  while (kept.length && !kept[kept.length - 1]!.trim()) kept.pop();
  const indent = Math.min(...kept.filter((l) => l.trim()).map((l) => /^[ \t]*/.exec(l)![0].length));
  return kept.map((l) => l.slice(Number.isFinite(indent) ? indent : 0)).join('\n');
}

/**
 * The examples of one file, by component name. `keep` says which lines a project keeps (module markers
 * applied); line numbers stay those of the file.
 */
export function examplesOf(text: string, file: string, keep?: readonly boolean[]): Map<string, Example[]> {
  const found = new Map<string, Example[]>();
  const open: { names: string[]; line: number; lines: string[] }[] = [];
  text.split(/\r?\n/).forEach((line, index) => {
    // The example markers themselves first: a project drops them, the examples read them.
    if (END.test(line)) {
      const frame = open.pop();
      if (!frame) throw new ExampleError(`${file}:${index + 1}: @bodyshell-example-end without a matching @bodyshell-example`);
      const code = dedent(frame.lines);
      for (const name of frame.names) {
        const list = found.get(name) ?? [];
        list.push({ file, line: frame.line, code });
        found.set(name, list);
      }
      return;
    }
    const start = START.exec(line);
    if (start) {
      open.push({ names: start[1]!.split(/[\s,]+/).filter(Boolean), line: index + 2, lines: [] });
      return;
    }
    if (keep && !keep[index]) return;
    for (const frame of open) frame.lines.push(line);
  });
  if (open.length) throw new ExampleError(`${file}:${open.at(-1)!.line - 1}: @bodyshell-example is never closed`);
  return found;
}

const SKIPPED = new Set(['node_modules', 'dist', 'target', 'bin', 'obj', '.git']);

function walk(root: string, dir = root, out: string[] = []): string[] {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (SKIPPED.has(e.name)) continue;
    const full = join(dir, e.name);
    if (e.isDirectory()) walk(root, full, out);
    else out.push(relative(root, full).split(sep).join('/'));
  }
  return out;
}

/**
 * Every example of a template, by component name, from the files its manifest lists in
 * `components.examples`, read as the full template has them (every module kept).
 */
export function readExamples(manifest: Manifest, templateDir: string): Map<string, Example[]> {
  const globs = manifest.components?.examples ?? [];
  const all = new Map<string, Example[]>();
  if (!globs.length || !existsSync(templateDir)) return all;
  const modules = new Set(Object.keys(manifest.modules));
  for (const file of walk(templateDir).filter((f) => globs.some((g) => matches(g, f))).sort()) {
    // Line feeds only, as in the registry: a checkout on Windows may give CRLF.
    const text = readFileSync(join(templateDir, file), 'utf8').replace(/\r\n/g, '\n');
    for (const [name, list] of examplesOf(text, file, keptLines(text, modules, file))) all.set(name, [...(all.get(name) ?? []), ...list]);
  }
  return all;
}
