// pyproject.toml, as far as components need it: the Python packages a component's block adds to the project's
// dependencies, and the packages a project lacks. Requirements are read one per line inside `dependencies = [ … ]` of
// [project] (`"name[extra]>=1.2,<2",`), which is how templates and `uv add` write them; environment markers are not
// read.

import type { PackageDef } from './manifest.js';

const SECTION = /^\s*\[([^\]]+)\]\s*(?:#.*)?$/;
const OPEN = /^\s*dependencies\s*=\s*\[/;
const ITEM = /^\s*"([^"]+)"\s*,?\s*(?:#.*)?$/;
const REQUIREMENT = /^([A-Za-z0-9](?:[A-Za-z0-9._-]*[A-Za-z0-9])?)\s*(?:\[([^\]]*)\])?\s*([^;]*?)\s*(?:;.*)?$/;

/** A package name as Python compares them (PEP 503): lower case, `-`, `_` and `.` alike. */
export function normalizeName(name: string): string {
  return name.toLowerCase().replace(/[-_.]+/g, '-');
}

/** A requirement string (`name[extra]>=1.2,<2`), or null when it is not one. */
export function parseRequirement(text: string): PackageDef | null {
  const m = REQUIREMENT.exec(text.trim());
  if (!m) return null;
  const dep: PackageDef = { name: m[1]!, version: m[3]!.replace(/\s+/g, '') };
  const extras = (m[2] ?? '').split(',').map((e) => e.trim()).filter(Boolean);
  if (extras.length) dep.features = extras;
  return dep;
}

/** A requirement as pyproject.toml writes it, without its quotes. */
export function requirementLine(dep: PackageDef): string {
  return `${dep.name}${dep.features?.length ? `[${dep.features.join(',')}]` : ''}${dep.version}`;
}

/** Whether two requirements say the same thing. */
export function sameRequirement(a: PackageDef, b: PackageDef): boolean {
  const extras = (d: PackageDef) => [...(d.features ?? [])].map(normalizeName).sort().join(',');
  return normalizeName(a.name) === normalizeName(b.name) && a.version.replace(/\s+/g, '') === b.version.replace(/\s+/g, '') && extras(a) === extras(b);
}

/** Each line of the text, with whether it sits inside `dependencies = [ … ]` of [project]. */
function dependencyLines(text: string): { line: string; inside: boolean }[] {
  let section = '';
  let inside = false;
  return text.split(/\r?\n/).map((line) => {
    const s = SECTION.exec(line);
    if (s && !inside) {
      section = s[1]!.trim();
      return { line, inside: false };
    }
    if (!inside && section === 'project' && OPEN.test(line)) {
      inside = !/\]\s*(?:#.*)?$/.test(line);
      return { line, inside: false };
    }
    if (inside && /^\s*\]/.test(line)) {
      inside = false;
      return { line, inside: false };
    }
    return { line, inside };
  });
}

/**
 * The requirements declared in the blocks marked for each component (`@bodyshell:if component:<name>`, the condition
 * alone) inside the dependencies of [project], by component name.
 */
export function componentRequirements(text: string): Map<string, PackageDef[]> {
  const out = new Map<string, PackageDef[]>();
  const stack: (string | null)[] = [];
  for (const { line, inside } of dependencyLines(text)) {
    const open = /@bodyshell:if\s+(.+?)\s*$/.exec(line);
    if (open) {
      stack.push(/^component:([a-z][a-z0-9-]*)$/.exec(open[1]!)?.[1] ?? null);
      continue;
    }
    if (/@bodyshell:end\b/.test(line)) {
      stack.pop();
      continue;
    }
    if (/@bodyshell:else\b/.test(line)) {
      stack[stack.length - 1] = null;
      continue;
    }
    const owner = stack.at(-1);
    const item = inside ? ITEM.exec(line) : null;
    const dep = item ? parseRequirement(item[1]!) : null;
    if (owner && dep) out.set(owner, [...(out.get(owner) ?? []), dep]);
  }
  return out;
}

/** The packages [project] depends on, by their normalized name. */
export function declaredRequirements(text: string): Map<string, PackageDef> {
  const out = new Map<string, PackageDef>();
  const lines = dependencyLines(text);
  for (const { line, inside } of lines) {
    if (inside) {
      const item = ITEM.exec(line);
      const dep = item ? parseRequirement(item[1]!) : null;
      if (dep) out.set(normalizeName(dep.name), dep);
    } else if (OPEN.test(line)) {
      // `dependencies = ["a", "b"]` on one line.
      for (const m of line.matchAll(/"([^"]+)"/g)) {
        const dep = parseRequirement(m[1]!);
        if (dep) out.set(normalizeName(dep.name), dep);
      }
    }
  }
  return out;
}

/**
 * pyproject.toml with the requirements it lacks added at the end of the dependencies of [project] (the list is made
 * when missing, and one written on one line is spread over several). A package it already depends on is left as it
 * is. Returns the text and the names added; null when the file has no [project] table.
 */
export function addRequirements(text: string, deps: PackageDef[]): { text: string; added: string[] } | null {
  const have = declaredRequirements(text);
  const missing = deps.filter((d) => !have.has(normalizeName(d.name)));
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((l) => SECTION.exec(l)?.[1]!.trim() === 'project');
  if (start < 0) return null;
  if (!missing.length) return { text, added: [] };
  const quoted = missing.map((d) => `"${requirementLine(d)}",`);
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    if (SECTION.test(lines[i]!)) {
      end = i;
      break;
    }
  }
  const open = lines.findIndex((l, i) => i > start && i < end && OPEN.test(l));
  if (open < 0) {
    // After the table's last key, before the blank lines that lead to the next table.
    let at = start + 1;
    for (let i = start + 1; i < end; i++) if (lines[i]!.trim() && !lines[i]!.trim().startsWith('#')) at = i + 1;
    lines.splice(at, 0, 'dependencies = [', ...quoted.map((q) => `    ${q}`), ']');
  } else if (/\]\s*(?:#.*)?$/.test(lines[open]!)) {
    const present = [...lines[open]!.matchAll(/"([^"]+)"/g)].map((m) => `"${m[1]}",`);
    lines.splice(open, 1, 'dependencies = [', ...[...present, ...quoted].map((q) => `    ${q}`), ']');
  } else {
    const close = lines.findIndex((l, i) => i > open && /^\s*\]/.test(l));
    const items = lines.slice(open + 1, close).map((l, i) => ({ l, i: open + 1 + i })).filter(({ l }) => ITEM.test(l));
    const last = items.at(-1);
    const indent = last ? /^\s*/.exec(last.l)![0] : '    ';
    // The list's last requirement takes the comma the next one needs.
    if (last && !/"\s*,/.test(last.l)) lines[last.i] = last.l.replace(/"(\s*(?:#.*)?)$/, '",$1');
    lines.splice(close, 0, ...quoted.map((q) => `${indent}${q}`));
  }
  return { text: lines.join(eol), added: missing.map((d) => d.name) };
}
