// npm packages (Node), as far as components need them: the range a package.json gives a package, the lowest version
// a range takes, whether a version is in a range, the packages source files import, and the packages a project's
// dependencies lack. package.json holds no comment, so no marker: a component's packages are those its own files
// import, which `check` compares with the ones its manifest declares.

import { existsSync, readFileSync } from 'node:fs';
import { isBuiltin } from 'node:module';
import { join } from 'node:path';
import { importsOf, packageOf, resolveImport } from './components.js';
import type { PackageDef } from './manifest.js';

/** Where a package.json names the packages a project uses, the ones it runs with first. */
const FIELDS = ['dependencies', 'peerDependencies', 'devDependencies', 'optionalDependencies'] as const;

type PackageJson = Record<string, unknown>;

function parse(text: string): PackageJson | null {
  try {
    const data: unknown = JSON.parse(text);
    return data && typeof data === 'object' && !Array.isArray(data) ? (data as PackageJson) : null;
  } catch {
    return null;
  }
}

function section(pkg: PackageJson, field: string): Record<string, string> {
  const value = pkg[field];
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, string>) : {};
}

/**
 * The range a package.json gives a package: the one of its dependencies, else of its peer, development or optional
 * ones. Undefined when it names the package nowhere, or is not a package.json.
 */
export function npmRange(text: string, name: string): string | undefined {
  const pkg = parse(text);
  if (!pkg) return undefined;
  for (const field of FIELDS) {
    const range = section(pkg, field)[name];
    if (typeof range === 'string') return range;
  }
  return undefined;
}

/** The packages a package.json's `dependencies` list, with their ranges. */
export function npmDependencies(text: string): Map<string, string> {
  const pkg = parse(text);
  return new Map(pkg ? Object.entries(section(pkg, 'dependencies')).filter(([, range]) => typeof range === 'string') : []);
}

// ------------------------------------------------------------------------------------------- package manager

/** The tool that installs a Node project's packages. */
export type NodeInstaller = 'npm' | 'bun';

/**
 * Bun when the project runs on it: a bun.lock (bun.lockb before Bun 1.2) beside its package.json, a packageManager
 * "bun@…", or an engines.bun; npm otherwise. Both read the same package.json, so only the commands told differ.
 */
export function nodeInstaller(projectDir: string): NodeInstaller {
  if (existsSync(join(projectDir, 'bun.lock')) || existsSync(join(projectDir, 'bun.lockb'))) return 'bun';
  const path = join(projectDir, 'package.json');
  const pkg = existsSync(path) ? parse(readFileSync(path, 'utf8')) : null;
  if (!pkg) return 'npm';
  if (typeof pkg['packageManager'] === 'string' && pkg['packageManager'].startsWith('bun@')) return 'bun';
  return typeof section(pkg, 'engines')['bun'] === 'string' ? 'bun' : 'npm';
}

/** The command that adds a package at a range to the dependencies: `npm install "ink@^8.0.0"`, `bun add "…"`. */
export function addPackageCommand(installer: NodeInstaller, name: string, range: string): string {
  return `${installer === 'bun' ? 'bun add' : 'npm install'} "${name}@${range}"`;
}

// ------------------------------------------------------------------------------------------- ranges

type Version = [number, number, number];
/** A version as a range writes one: a part left out, `x` or `*` is null. */
type Partial3 = [number | null, number | null, number | null];

const compare = (a: Version, b: Version) => a.map((n, i) => n - b[i]!).find((d) => d !== 0) ?? 0;

function parseVersion(v: string): Version | null {
  const m = /^v?(\d+)\.(\d+)\.(\d+)/.exec(v.trim());
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

function parsePartial(v: string): Partial3 | null {
  const m = /^v?(\d+|[xX*])(?:\.(\d+|[xX*]))?(?:\.(\d+|[xX*]))?(?:[-+][0-9A-Za-z.+-]*)?$/.exec(v);
  if (!m) return null;
  const part = (s: string | undefined) => (s === undefined || /[xX*]/.test(s) ? null : Number(s));
  const out: Partial3 = [part(m[1]), part(m[2]), part(m[3])];
  // After a part left open, the rest is open too ("1.x.3" is "1.x").
  if (out[0] === null) return [null, null, null];
  if (out[1] === null) return [out[0], null, null];
  return out;
}

const floor = (p: Partial3): Version => [p[0] ?? 0, p[1] ?? 0, p[2] ?? 0];

/** The first version above every version a partial one stands for; null when it stands for all of them. */
function above(p: Partial3): Version | null {
  if (p[0] === null) return null;
  if (p[1] === null) return [p[0] + 1, 0, 0];
  if (p[2] === null) return [p[0], p[1] + 1, 0];
  return [p[0], p[1], p[2] + 1];
}

/** The versions a comparator takes, from `low` on and below `high` (null: no bound); null when it is not one. */
function bounds(comparator: string): { low: Version | null; high: Version | null } | null {
  const m = /^(\^|~|>=|<=|>|<|=)?(.*)$/.exec(comparator);
  const p = m ? parsePartial(m[2]!) : null;
  if (!m || !p) return null;
  const from = floor(p);
  switch (m[1]) {
    case '^': {
      // Up to the next change of the first part that is not 0, among those written.
      if (p[0] === null) return { low: null, high: null };
      if (p[0] > 0 || p[1] === null) return { low: from, high: [p[0] + 1, 0, 0] };
      if (p[1] > 0 || p[2] === null) return { low: from, high: [0, p[1] + 1, 0] };
      return { low: from, high: [0, 0, p[2] + 1] };
    }
    case '~':
      if (p[0] === null) return { low: null, high: null };
      return { low: from, high: p[1] === null ? [p[0] + 1, 0, 0] : [p[0], p[1] + 1, 0] };
    case '>=':
      return { low: from, high: null };
    case '>':
      return { low: above(p) ?? [Infinity, 0, 0], high: null };
    case '<':
      return { low: null, high: from };
    case '<=':
      return { low: null, high: above(p) };
    default:
      // A version alone is that version; a partial one, every version it stands for.
      return p[0] === null ? { low: null, high: null } : { low: from, high: above(p) };
  }
}

/** The comparators of each alternative of a range (`a || b`), spaces after an operator and hyphen ranges settled. */
function alternatives(range: string): string[][] {
  return range.split('||').map((alt) => {
    const hyphen = /^\s*(\S+)\s+-\s+(\S+)\s*$/.exec(alt);
    const text = hyphen ? `>=${hyphen[1]} <=${hyphen[2]}` : alt.replace(/(\^|~|>=|<=|>|<|=)\s+/g, '$1');
    const parts = text.trim().split(/\s+/).filter(Boolean);
    return parts.length ? parts : ['*'];
  });
}

/**
 * Whether a version is in an npm range: `^8.0.0`, `~8.1.2`, `8.x`, `>=8.0.0 <9`, `8.0.0 - 8.4.0`, alternatives joined
 * by `||`. A version alone is that version only. Pre-release tags are not compared.
 */
export function npmAccepts(range: string, version: string): boolean {
  const v = parseVersion(version);
  if (!v) return false;
  return alternatives(range).some((comparators) =>
    comparators.every((c) => {
      const b = bounds(c);
      return !!b && (!b.low || compare(v, b.low) >= 0) && (!b.high || compare(v, b.high) < 0);
    }),
  );
}

/**
 * The lowest version an npm range takes, the one the project is written for: `^8.0.0`, `>=8.0.0 <9` and `8.0.0` give
 * 8.0.0. Null when the range has no lowest version (`*`, `<9`) or is not a range of versions (a tag, an address).
 */
export function npmLowest(range: string): string | null {
  let lowest: Version | null = null;
  for (const comparators of alternatives(range)) {
    let low: Version | null = null;
    for (const c of comparators) {
      const b = bounds(c);
      if (!b) return null;
      if (b.low && (!low || compare(b.low, low) > 0)) low = b.low;
    }
    if (!low) return null;
    if (!lowest || compare(low, lowest) < 0) lowest = low;
  }
  return lowest ? lowest.join('.') : null;
}

// ------------------------------------------------------------------------------------------- imports

const SOURCE = /\.(?:[cm]?[jt]sx?|css)$/;

/**
 * The npm packages these files of a template import, sorted: every specifier that names neither a file of the
 * template nor one of Node's own modules (`node:fs`, `fs`). Scripts are read (.ts, .tsx, .js…) and style sheets (`@import "tw-animate-css"`).
 */
export function importedPackages(templateDir: string, files: string[], aliases: Record<string, string> = {}): string[] {
  const found = new Set<string>();
  for (const file of files) {
    if (!SOURCE.test(file) || !existsSync(join(templateDir, file))) continue;
    for (const spec of importsOf(readFileSync(join(templateDir, file), 'utf8'), file)) {
      if (isBuiltin(spec) || resolveImport(templateDir, file, spec, aliases) !== null) continue;
      found.add(packageOf(spec));
    }
  }
  return [...found].sort();
}

// ------------------------------------------------------------------------------------------- adding

/**
 * A package.json with the packages it lacks added to its `dependencies`, in the order npm keeps them. A package it
 * names already, in any of its lists, is left as it is. The file keeps its indentation and line endings. Returns the
 * text and the names added; null when the text is not a package.json.
 */
export function addNpmPackages(text: string, deps: PackageDef[]): { text: string; added: string[] } | null {
  const pkg = parse(text);
  if (!pkg) return null;
  const missing = deps.filter((d) => !FIELDS.some((f) => d.name in section(pkg, f)));
  if (!missing.length) return { text, added: [] };
  const all = { ...section(pkg, 'dependencies') };
  for (const d of missing) all[d.name] = d.version;
  const dependencies = Object.fromEntries(Object.entries(all).sort(([a], [b]) => a.localeCompare(b, 'en')));
  // Where it is; a package.json without one gets it before its other lists of packages, else at the end.
  const out: PackageJson = {};
  let placed = false;
  for (const [key, value] of Object.entries(pkg)) {
    if (key === 'dependencies' || (!placed && !('dependencies' in pkg) && (FIELDS as readonly string[]).includes(key))) {
      out['dependencies'] = dependencies;
      placed = true;
      if (key === 'dependencies') continue;
    }
    out[key] = value;
  }
  if (!placed) out['dependencies'] = dependencies;
  const indent = /^([ \t]+)"/m.exec(text)?.[1] ?? '  ';
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  return { text: JSON.stringify(out, null, indent).replace(/\n/g, eol) + (/\n\s*$/.test(text) ? eol : ''), added: missing.map((d) => d.name) };
}
