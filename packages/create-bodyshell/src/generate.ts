// Turns a full template into a project: copy, drop what the selected modules do not own,
// resolve code markers, rename the app, record where it came from.

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { componentFlag, keptComponents, loadCatalog } from './components.js';
import { evaluate } from './expr.js';
import { matches, matchesAny } from './glob.js';
import { applicable, MANIFEST_FILE, type Manifest } from './manifest.js';
import { applyMarkers } from './markers.js';
import { fill, type AppNames } from './names.js';

export const RECORD_FILE = 'bodyshell.json';

/**
 * Never copied from a template checkout, whatever the manifest says: dependencies, build outputs (npm, Cargo,
 * .NET, Electron, and the app packages of a WinUI build), Python's virtual environment and caches, and tool folders.
 */
const ALWAYS_EXCLUDED = [
  '**/node_modules',
  '**/target',
  '**/bin',
  '**/obj',
  '**/dist',
  '**/dist-electron',
  '**/AppPackages',
  '**/BundleArtifacts',
  '**/.venv',
  '**/__pycache__',
  '**/.pytest_cache',
  '**/.git',
  '**/.vs',
];

const BINARY_EXT = /\.(png|jpe?g|gif|webp|ico|icns|bmp|ttf|otf|woff2?|eot|zip|gz|tgz|exe|dll|so|dylib|pdb|wasm|mp3|mp4|wav|ogg)$/i;

export interface GenerateOptions {
  manifest: Manifest;
  templateDir: string;
  targetDir: string;
  modules: string[];
  /** Components kept one by one beyond the modules (`add <component>`): their `component:<name>` blocks stay. */
  components?: string[];
  /**
   * The modules whose components are all kept (default: `modules`). A generation that brings the modules of an
   * added component, only to take that component's files, keeps the other components of those modules out.
   */
  componentModules?: string[];
  profile: string;
  names: AppNames;
  origin: { version: string | null; ref: string; commit: string | null; repo: string | null };
  cliVersion: string;
}

export interface GenerateResult {
  files: number;
  removed: number;
  /** The project's files, relative, in alphabetical order. */
  paths: string[];
  /** The template's files left out with the modules not kept, as the template names them. */
  leftOut: string[];
}

function toPosix(p: string): string {
  return p.split(sep).join('/');
}

function walk(root: string, dir = root, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(root, full, out);
    else out.push(toPosix(relative(root, full)));
  }
  return out;
}

function removeEmptyDirs(dir: string, root = dir): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) removeEmptyDirs(join(dir, entry.name), root);
  }
  if (dir !== root && readdirSync(dir).length === 0) rmdirSync(dir);
}

export function isText(path: string): boolean {
  if (BINARY_EXT.test(path)) return false;
  const buf = readFileSync(path);
  return !buf.subarray(0, 8192).includes(0);
}

/** Copies the template's files, without build outputs and repository-only files. */
export function copyTemplate(templateDir: string, targetDir: string, manifest: Manifest): void {
  const excluded = [...ALWAYS_EXCLUDED, ...(manifest.exclude ?? []), MANIFEST_FILE];
  cpSync(templateDir, targetDir, {
    recursive: true,
    filter: (src) => {
      const rel = toPosix(relative(templateDir, src));
      return rel === '' || !excluded.some((g) => matches(g, rel) || matches(g.replace(/^\*\*\//, ''), rel));
    },
  });
}

const COMPONENT_MARKER = /@bodyshell:if\s[^\n]*\bcomponent:/;

/** Whether a text marks blocks by component (`@bodyshell:if component:<name>`). */
export function hasComponentMarkers(text: string): boolean {
  return COMPONENT_MARKER.test(text);
}

/** The files of a template that a project may hold, relative and sorted: no build output, no repository-only file. */
export function templateFiles(templateDir: string, manifest: Manifest): string[] {
  const excluded = [...ALWAYS_EXCLUDED, ...(manifest.exclude ?? []), MANIFEST_FILE];
  const skip = (rel: string) => excluded.some((g) => matches(g, rel) || matches(g.replace(/^\*\*\//, ''), rel));
  const out: string[] = [];
  const visit = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      const rel = toPosix(relative(templateDir, full));
      if (skip(rel)) continue;
      if (entry.isDirectory()) visit(full);
      else out.push(rel);
    }
  };
  visit(templateDir);
  return out.sort();
}

/**
 * What the markers of a generation test: the modules and, when a file marks blocks by component, `component:<name>`
 * for each component kept.
 */
function markerSelection(o: GenerateOptions, texts: Iterable<string>): Set<string> {
  const selected = new Set(o.modules);
  // Adding a component temporarily brings its owner's translations, but not the owner's settings.
  for (const name of o.componentModules ?? o.modules) selected.add(`project:${name}`);
  if (!o.manifest.components || ![...texts].some((t) => COMPONENT_MARKER.test(t))) return selected;
  const catalog = loadCatalog(o.manifest, o.templateDir);
  for (const c of keptComponents(o.manifest, catalog, o.componentModules ?? o.modules, o.components ?? [])) selected.add(componentFlag(c));
  return selected;
}

/** Files of the copy that the selection does not keep. */
export function filesToRemove(manifest: Manifest, files: string[], selected: ReadonlySet<string>): string[] {
  const rules = Object.entries(manifest.modules).flatMap(([module, def]) =>
    (def.files ?? []).map((r) => (typeof r === 'string' ? { module, path: r, when: undefined } : { module, path: r.path, when: r.when })),
  );
  return files.filter((file) => {
    const owners = rules.filter((r) => matches(r.path, file));
    if (!owners.length) return false;
    return !owners.some((r) => selected.has(r.module) && (!r.when || evaluate(r.when, selected)));
  });
}

function pruneNpm(targetDir: string, manifest: Manifest, selected: ReadonlySet<string>): void {
  const pkgPath = join(targetDir, 'package.json');
  if (!existsSync(pkgPath)) return;
  // An entry another selected module still lists stays.
  const unusedOf = (field: 'npm' | 'scripts' | 'packageFields') =>
    Object.entries(manifest.modules)
      .filter(([n]) => !selected.has(n))
      .flatMap(([, def]) => def[field] ?? [])
      .filter((item) => !Object.entries(manifest.modules).some(([n, def]) => selected.has(n) && def[field]?.includes(item)));
  const unusedPackages = unusedOf('npm');
  const unusedScripts = unusedOf('scripts');
  const unusedFields = unusedOf('packageFields');
  if (!unusedPackages.length && !unusedScripts.length && !unusedFields.length) return;
  const raw = readFileSync(pkgPath, 'utf8');
  const pkg = JSON.parse(raw) as Record<string, Record<string, string> | undefined>;
  for (const field of ['dependencies', 'devDependencies', 'optionalDependencies']) {
    const deps = pkg[field];
    if (deps) for (const name of unusedPackages) delete deps[name];
  }
  const scripts = pkg['scripts'];
  if (scripts) for (const name of unusedScripts) delete scripts[name];
  for (const name of unusedFields) delete pkg[name];
  const indent = /^(\s+)"/m.exec(raw)?.[1] ?? '  ';
  writeFileSync(pkgPath, JSON.stringify(pkg, null, indent) + (raw.endsWith('\n') ? '\n' : ''));
}

/** Splits "a.b.c" into the object holding "c" and the key "c", or null when a step is missing. */
function locate(root: unknown, path: string): { parent: Record<string, unknown>; key: string } | null {
  const steps = path.split('.');
  let node = root;
  for (const step of steps.slice(0, -1)) {
    if (!node || typeof node !== 'object') return null;
    node = (node as Record<string, unknown>)[step];
  }
  if (!node || typeof node !== 'object') return null;
  const key = steps[steps.length - 1]!;
  return key in (node as object) ? { parent: node as Record<string, unknown>, key } : null;
}

export function hasJsonKey(root: unknown, path: string): boolean {
  return locate(root, path) !== null;
}

/** Removes every string item of `drop` from the arrays under `node`. Returns whether anything went. */
function dropItems(node: unknown, drop: ReadonlySet<string>): boolean {
  if (!node || typeof node !== 'object') return false;
  let changed = false;
  if (Array.isArray(node)) {
    for (let i = node.length - 1; i >= 0; i--) {
      if (typeof node[i] === 'string' && drop.has(node[i] as string)) {
        node.splice(i, 1);
        changed = true;
      } else if (dropItems(node[i], drop)) changed = true;
    }
  } else {
    for (const v of Object.values(node)) if (dropItems(v, drop)) changed = true;
  }
  return changed;
}

/** Whether `value` is a string item of an array under `node`. */
export function hasJsonItem(node: unknown, value: string): boolean {
  if (!node || typeof node !== 'object') return false;
  if (Array.isArray(node)) return node.some((v) => v === value || hasJsonItem(v, value));
  return Object.values(node).some((v) => hasJsonItem(v, value));
}

/**
 * Removes the JSON keys and array items of the modules left out (one another selected module also lists for the same
 * glob stays).
 */
function pruneJson(targetDir: string, manifest: Manifest, selected: ReadonlySet<string>, files: string[]): void {
  type Owned = 'jsonKeys' | 'jsonItems';
  const plan = (field: Owned) => {
    const kept = new Set(
      Object.entries(manifest.modules)
        .filter(([n]) => selected.has(n))
        .flatMap(([, def]) => Object.entries(def[field] ?? {}).flatMap(([glob, keys]) => keys.map((k) => `${glob}\0${k}`))),
    );
    const drop = new Map<string, string[]>();
    for (const [name, def] of Object.entries(manifest.modules)) {
      if (selected.has(name)) continue;
      for (const [glob, keys] of Object.entries(def[field] ?? {})) {
        for (const file of files.filter((f) => matches(glob, f))) {
          drop.set(file, [...(drop.get(file) ?? []), ...keys.filter((k) => !kept.has(`${glob}\0${k}`))]);
        }
      }
    }
    return drop;
  };
  const keys = plan('jsonKeys');
  const items = plan('jsonItems');
  for (const file of new Set([...keys.keys(), ...items.keys()])) {
    const full = join(targetDir, file);
    const dropKeys = keys.get(file) ?? [];
    const dropValues = new Set(items.get(file) ?? []);
    if ((!dropKeys.length && !dropValues.size) || !existsSync(full)) continue;
    const raw = readFileSync(full, 'utf8');
    const data = JSON.parse(raw) as unknown;
    let changed = false;
    for (const k of dropKeys) {
      const at = locate(data, k);
      if (at) {
        delete at.parent[at.key];
        changed = true;
      }
    }
    if (dropValues.size && dropItems(data, dropValues)) changed = true;
    if (!changed) continue;
    const indent = /^(\s+)"/m.exec(raw)?.[1] ?? '  ';
    writeFileSync(full, JSON.stringify(data, null, indent) + (raw.endsWith('\n') ? '\n' : ''));
  }
}

/**
 * A file's text with the identity's tokens replaced by the names given; the text as it is when the identity leaves the
 * file alone. One pass, so that a replacement is never replaced again ("Bodyshell" -> "{pascal}" must not touch the
 * "{name}" an earlier token wrote); at one position, the first token in the manifest's order wins. `found` hears of
 * each token replaced.
 */
export function withIdentity(manifest: Manifest, names: AppNames, file: string, text: string, found?: (find: string, replacement: string) => void): string {
  const { tokens, include, exclude } = manifest.identity;
  if (!tokens.length || (include && !matchesAny(include, file)) || matchesAny(exclude, file)) return text;
  const replacements = new Map(tokens.map((t) => [t.find, fill(t.replace, names)] as const));
  const pattern = new RegExp(tokens.map((t) => t.find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
  return text.replace(pattern, (find) => {
    const replacement = replacements.get(find) ?? find;
    found?.(find, replacement);
    return replacement;
  });
}

function renameIdentity(targetDir: string, manifest: Manifest, names: AppNames, files: string[]): void {
  const { renames } = manifest.identity;
  for (const file of files) {
    const full = join(targetDir, file);
    if (!existsSync(full) || !isText(full)) continue;
    const before = readFileSync(full, 'utf8');
    const after = withIdentity(manifest, names, file, before);
    if (after !== before) writeFileSync(full, after);
  }
  for (const r of renames ?? []) {
    const from = join(targetDir, r.from);
    const to = join(targetDir, fill(r.to, names));
    if (from !== to && existsSync(from)) {
      mkdirSync(dirname(to), { recursive: true });
      renameSync(from, to);
    }
  }
}

export function generate(o: GenerateOptions): GenerateResult {
  const selected = new Set(o.modules);
  copyTemplate(o.templateDir, o.targetDir, o.manifest);

  let files = walk(o.targetDir);
  const removed = filesToRemove(o.manifest, files, selected);
  for (const f of removed) rmSync(join(o.targetDir, f), { force: true });
  files = files.filter((f) => !removed.includes(f));

  const texts = new Map<string, string>();
  for (const f of files) {
    const full = join(o.targetDir, f);
    if (isText(full)) texts.set(f, readFileSync(full, 'utf8'));
  }
  const markers = markerSelection(o, texts.values());
  for (const [f, text] of texts) {
    const out = applyMarkers(text, markers, f);
    if (out !== null) writeFileSync(join(o.targetDir, f), out);
  }

  pruneNpm(o.targetDir, o.manifest, selected);
  pruneJson(o.targetDir, o.manifest, selected, files);
  renameIdentity(o.targetDir, o.manifest, o.names, files);
  removeEmptyDirs(o.targetDir);

  // The checks of this project, for `create-bodyshell verify` and for whoever opens it.
  const verify = applicable(o.manifest.verify, o.modules).map((command) => fill(command, o.names));
  const record = {
    template: o.manifest.stack,
    version: o.origin.version,
    ref: o.origin.ref,
    commit: o.origin.commit,
    repository: o.origin.repo,
    profile: o.profile,
    modules: o.modules,
    // Always written, even empty, so that a project made before records listed its checks can be told apart.
    verify,
    name: o.names.name,
    names: o.names,
    createdWith: `create-bodyshell@${o.cliVersion}`,
  };
  writeFileSync(join(o.targetDir, RECORD_FILE), JSON.stringify(record, null, 2) + '\n');
  const paths = walk(o.targetDir).sort();
  return { files: paths.length, removed: removed.length, paths, leftOut: [...removed].sort() };
}

export function isEmptyDir(dir: string): boolean {
  return !existsSync(dir) || (statSync(dir).isDirectory() && readdirSync(dir).length === 0);
}
