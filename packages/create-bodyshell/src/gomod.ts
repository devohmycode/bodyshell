// go.mod, as far as components need it: the module's path, which a Go file imports the module's own packages by, the
// modules it requires, the modules a component's blocks add to them, and the modules a project lacks. A requirement
// is read from one line, `path version` inside `require ( … )` or after `require`, which is how `go mod tidy` writes
// them. A requirement marked `// indirect` is one Go added for another module: it is read as required, and never as
// a component's own.

import { namesIn } from './expr.js';
import type { PackageDef } from './manifest.js';

/** The file that names a Go module and the modules it requires. */
export const GO_MOD = 'go.mod';

const OPEN = /^\s*require\s*\(\s*(?:\/\/.*)?$/;
const CLOSE = /^\s*\)\s*(?:\/\/.*)?$/;
const IN_BLOCK = /^\s*("[^"]+"|[^\s"()]+)\s+(v[^\s()]+)\s*(\/\/.*)?$/;
const SINGLE = /^\s*require\s+("[^"]+"|[^\s"()]+)\s+(v[^\s()]+)\s*(\/\/.*)?$/;

/** A requirement as one line of go.mod holds it. */
export interface GoRequirement {
  name: string;
  version: string;
  /** Marked `// indirect`: required by another module, not by the project's own code. */
  indirect: boolean;
}

const unquote = (s: string) => s.replace(/^"(.*)"$/, '$1');

/** Each line of the text, with whether it sits inside a `require ( … )` block. */
function requireLines(text: string): { line: string; inside: boolean }[] {
  let inside = false;
  return text.split(/\r?\n/).map((line) => {
    if (!inside && OPEN.test(line)) {
      inside = true;
      return { line, inside: false };
    }
    if (inside && CLOSE.test(line)) {
      inside = false;
      return { line, inside: false };
    }
    return { line, inside };
  });
}

/** The requirement a line holds, inside a `require ( … )` block or on a line of its own; null when it holds none. */
export function parseRequirement(line: string, inside: boolean): GoRequirement | null {
  if (/^\s*\/\//.test(line)) return null;
  const m = (inside ? IN_BLOCK : SINGLE).exec(line);
  return m ? { name: unquote(m[1]!), version: m[2]!, indirect: /^\/\/\s*indirect\b/.test(m[3] ?? '') } : null;
}

/** The module's path (`module example.com/app`), or null when the text names none. */
export function modulePath(text: string): string | null {
  const m = /^\s*module\s+("[^"]+"|\S+)\s*(?:\/\/.*)?$/m.exec(text);
  return m ? unquote(m[1]!) : null;
}

/** Every module a go.mod requires, by its path. */
export function requirements(text: string): Map<string, GoRequirement> {
  const out = new Map<string, GoRequirement>();
  for (const { line, inside } of requireLines(text)) {
    const req = parseRequirement(line, inside);
    if (req) out.set(req.name, req);
  }
  return out;
}

/**
 * The components a marker's condition names, when any one of its names is enough to keep the block (`a || b`, no `!`,
 * no `&&`): a module can be required once only, so the components that share one share its block
 * (`@bodyshell:if gallery || component:list || component:table`). Empty for any other condition.
 */
function componentsOf(condition: string): string[] {
  if (/[!&()]/.test(condition)) return [];
  return namesIn(condition).flatMap((n) => (/^component:[a-z][a-z0-9-]*$/.test(n) ? [n.slice('component:'.length)] : []));
}

/**
 * The modules required in the blocks marked for each component (`@bodyshell:if component:<name>`, alone or among
 * names any of which keeps the block), by component name. Those marked `// indirect` are left out.
 */
export function componentModules(text: string): Map<string, PackageDef[]> {
  const out = new Map<string, PackageDef[]>();
  const stack: string[][] = [];
  for (const { line, inside } of requireLines(text)) {
    const open = /@bodyshell:if\s+(.+?)\s*$/.exec(line);
    if (open) {
      stack.push(componentsOf(open[1]!));
      continue;
    }
    if (/@bodyshell:end\b/.test(line)) {
      stack.pop();
      continue;
    }
    if (/@bodyshell:else\b/.test(line)) {
      stack[stack.length - 1] = [];
      continue;
    }
    const owners = stack.at(-1) ?? [];
    const req = owners.length ? parseRequirement(line, inside) : null;
    if (!req || req.indirect) continue;
    for (const owner of owners) out.set(owner, [...(out.get(owner) ?? []), { name: req.name, version: req.version }]);
  }
  return out;
}

/** A requirement as go.mod writes it. */
export function moduleLine(dep: PackageDef): string {
  return `${dep.name} ${dep.version}`;
}

/** Whether two requirements are the same module at the same version. */
export function sameModule(a: PackageDef, b: PackageDef): boolean {
  return a.name === b.name && a.version.trim() === b.version.trim();
}

/**
 * go.mod with the modules it lacks: at the end of its first `require ( … )` block that holds a requirement of the
 * project's own (not `// indirect`), else of its first block, else in a block added at the end. A module it already
 * requires, at any version, is left as it is. Returns the text and the paths added; null when the text is not a
 * go.mod (no `module` line).
 */
export function addModules(text: string, deps: PackageDef[]): { text: string; added: string[] } | null {
  if (modulePath(text) === null) return null;
  const have = requirements(text);
  const missing = deps.filter((d) => !have.has(d.name));
  if (!missing.length) return { text, added: [] };
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.split(/\r?\n/);
  const marked = requireLines(text);
  // The blocks, as the index of their closing line, with whether they hold a requirement of the project's own.
  const blocks: { close: number; own: boolean; indent: string }[] = [];
  let current: { own: boolean; indent: string } | null = null;
  marked.forEach(({ line, inside }, i) => {
    if (OPEN.test(line) && !inside) current = { own: false, indent: '\t' };
    else if (current && inside) {
      const req = parseRequirement(line, true);
      if (req) {
        current.indent = /^\s*/.exec(line)![0] || '\t';
        if (!req.indirect) current.own = true;
      }
    } else if (current && CLOSE.test(line)) {
      blocks.push({ close: i, ...current });
      current = null;
    }
  });
  const block = blocks.find((b) => b.own) ?? blocks[0];
  if (block) {
    lines.splice(block.close, 0, ...missing.map((d) => `${block.indent}${moduleLine(d)}`));
    return { text: lines.join(eol), added: missing.map((d) => d.name) };
  }
  while (lines.length && lines.at(-1) === '') lines.pop();
  lines.push('', 'require (', ...missing.map((d) => `\t${moduleLine(d)}`), ')', '');
  return { text: lines.join(eol), added: missing.map((d) => d.name) };
}
