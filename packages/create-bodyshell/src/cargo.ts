// Cargo.toml and Cargo.lock, as far as components need them: the crates a component's block declares, the crates
// a project lacks, and the version of a crate a project is locked to. Dependency lines are read one by one
// (`name = "1"` or `name = { version = "1", features = [...] }` on one line), which is how templates write them.

import type { PackageDef } from './manifest.js';

const SECTION = /^\s*\[([^\]]+)\]\s*(?:#.*)?$/;
const LINE = /^\s*([A-Za-z0-9_-]+)\s*=\s*(.+?)\s*$/;

function unquote(s: string): string {
  return s.trim().replace(/^"(.*)"$/, '$1');
}

/** The value of `key = …` inside an inline table, or undefined. */
function field(table: string, key: string): string | undefined {
  const m = new RegExp(`(?:^|[{,])\\s*${key.replace(/-/g, '\\-')}\\s*=\\s*("[^"]*"|\\[[^\\]]*\\]|true|false)`).exec(table);
  return m?.[1];
}

/** A dependency line of Cargo.toml, or null when the line is not one. */
export function parseDependency(line: string): PackageDef | null {
  const code = line.replace(/\s+#.*$/, '');
  const m = LINE.exec(code);
  if (!m) return null;
  const [, name, value] = m as unknown as [string, string, string];
  if (value.startsWith('"')) return { name, version: unquote(value) };
  if (!value.startsWith('{')) return null;
  const version = field(value, 'version');
  if (!version) return null;
  const dep: PackageDef = { name, version: unquote(version) };
  const pkg = field(value, 'package');
  if (pkg) dep.package = unquote(pkg);
  const features = field(value, 'features');
  if (features) {
    const list = [...features.matchAll(/"([^"]*)"/g)].map((f) => f[1]!);
    if (list.length) dep.features = list;
  }
  if (field(value, 'default-features') === 'false') dep.defaultFeatures = false;
  return dep;
}

/** The line Cargo.toml gives a dependency. */
export function dependencyLine(dep: PackageDef): string {
  const extra: string[] = [];
  if (dep.package) extra.push(`package = "${dep.package}"`);
  if (dep.defaultFeatures === false) extra.push('default-features = false');
  if (dep.features?.length) extra.push(`features = [${dep.features.map((f) => `"${f}"`).join(', ')}]`);
  return extra.length ? `${dep.name} = { version = "${dep.version}", ${extra.join(', ')} }` : `${dep.name} = "${dep.version}"`;
}

/** Whether two declarations of a dependency say the same thing. */
export function sameDependency(a: PackageDef, b: PackageDef): boolean {
  const features = (d: PackageDef) => [...(d.features ?? [])].sort().join(',');
  return (
    a.name === b.name &&
    a.version === b.version &&
    (a.package ?? '') === (b.package ?? '') &&
    (a.defaultFeatures ?? true) === (b.defaultFeatures ?? true) &&
    features(a) === features(b)
  );
}

/** Whether a section header names a table of dependencies ([dependencies], [target.'cfg(windows)'.dependencies]…). */
function isDependencies(section: string): boolean {
  return /(^|\.)(dev-|build-)?dependencies$/.test(section.trim());
}

/**
 * The dependencies declared in the blocks marked for each component (`@bodyshell:if component:<name>`, the condition
 * alone), by component name.
 */
export function componentCrates(text: string): Map<string, PackageDef[]> {
  const out = new Map<string, PackageDef[]>();
  const stack: (string | null)[] = [];
  let section = '';
  for (const line of text.split(/\r?\n/)) {
    const open = /@bodyshell:if\s+(.+?)\s*$/.exec(line);
    if (open) {
      const name = /^component:([a-z][a-z0-9-]*)$/.exec(open[1]!)?.[1] ?? null;
      stack.push(name);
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
    const s = SECTION.exec(line);
    if (s) {
      section = s[1]!;
      continue;
    }
    const owner = stack.at(-1);
    if (!owner || !isDependencies(section)) continue;
    const dep = parseDependency(line);
    if (dep) out.set(owner, [...(out.get(owner) ?? []), dep]);
  }
  return out;
}

/** Every dependency key a Cargo.toml declares, in any table of dependencies. */
export function declaredCrates(text: string): Map<string, PackageDef> {
  const out = new Map<string, PackageDef>();
  let section = '';
  for (const line of text.split(/\r?\n/)) {
    const s = SECTION.exec(line);
    if (s) {
      section = s[1]!;
      continue;
    }
    if (!isDependencies(section)) continue;
    const dep = parseDependency(line);
    if (dep) out.set(dep.name, dep);
    else {
      // A dependency written over several lines still counts as declared.
      const key = /^\s*([A-Za-z0-9_-]+)\s*=/.exec(line)?.[1];
      if (key && !out.has(key)) out.set(key, { name: key, version: '' });
    }
  }
  return out;
}

/**
 * Cargo.toml with the dependencies it lacks added at the end of its [dependencies] table (created when missing).
 * A dependency it already declares, under the same key, is left as it is. Returns the text and the names added.
 */
export function addCrates(text: string, deps: PackageDef[]): { text: string; added: string[] } {
  const have = declaredCrates(text);
  const missing = deps.filter((d) => !have.has(d.name));
  if (!missing.length) return { text, added: [] };
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((l) => SECTION.exec(l)?.[1]!.trim() === 'dependencies');
  const added = missing.map(dependencyLine);
  if (start < 0) {
    while (lines.length && lines.at(-1) === '') lines.pop();
    lines.push('', '[dependencies]', ...added, '');
    return { text: lines.join(eol), added: missing.map((d) => d.name) };
  }
  // After the table's last dependency, before the blank lines and comments that lead to the next table.
  let end = start + 1;
  for (let i = start + 1; i < lines.length && !SECTION.test(lines[i]!); i++) {
    if (lines[i]!.trim() && !lines[i]!.trim().startsWith('#')) end = i + 1;
  }
  lines.splice(end, 0, ...added);
  return { text: lines.join(eol), added: missing.map((d) => d.name) };
}

/** The versions of a crate a Cargo.lock holds (several when two versions are locked). */
export function lockedVersions(lock: string, crate: string): string[] {
  const out: string[] = [];
  for (const block of lock.split(/^\[\[package\]\]\s*$/m).slice(1)) {
    const name = /^name\s*=\s*"([^"]+)"/m.exec(block)?.[1];
    const version = /^version\s*=\s*"([^"]+)"/m.exec(block)?.[1];
    if (name === crate && version) out.push(version);
  }
  return out;
}

/** The name of the package a Cargo.toml declares (its `[package]` table), or null. */
export function packageName(text: string): string | null {
  let section = '';
  for (const line of text.split(/\r?\n/)) {
    const s = SECTION.exec(line);
    if (s) section = s[1]!.trim();
    else if (section === 'package') {
      const m = /^\s*name\s*=\s*"([^"]+)"/.exec(line);
      if (m) return m[1]!;
    }
  }
  return null;
}
