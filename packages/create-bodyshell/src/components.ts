// Components: the single pieces of a template (a code block, a prompt input, a dialog) that
// `create-bodyshell add <component>` copies into a project and that the registries publish one by one.
//
// A web template names a folder: each file in it that matches the pattern is a component, and its
// imports say which other components, shared files and npm packages it needs. A native template
// lists its components by hand, with their files.

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, posix } from 'node:path';
import { TemplateError } from './errors.js';
import { matches } from './glob.js';
import type { ComponentPackages, ComponentsDef, Manifest } from './manifest.js';

export interface Component {
  /** Kebab case: "code-block". */
  name: string;
  title: string;
  description: string;
  /** Main file, relative to the template. */
  file: string;
  /** The main file and the shared files it imports (not other components), relative to the template. */
  files: string[];
  /** Components it uses directly. */
  requires: string[];
  /** npm packages its files import. */
  npm: string[];
  /** Other names that find it: the file's own name, names from the manifest. */
  aliases: string[];
  /** The packages of other ecosystems it declares (Cargo crates…), from the manifest. */
  packages?: ComponentPackages;
}

export interface Closure {
  /** The components, those they need included, in a stable order. */
  components: string[];
  /** Every file they need, relative to the template, sorted. */
  files: string[];
  /** Every npm package their files import, sorted. */
  npm: string[];
}

export class CatalogError extends TemplateError {}

const SCANNED = /\.(m?[jt]sx?|vue|svelte|css)$/;
const CANDIDATE_EXT = ['', '.ts', '.tsx', '.js', '.vue', '.svelte', '.css', '/index.ts', '/index.tsx', '/index.js'];

/** "CodeBlock.vue" -> "code-block", "AppButton.vue" -> "button", "prompt-input.tsx" -> "prompt-input". */
export function componentName(fileName: string): string {
  let stem = fileName.replace(/\.[^.]+$/, '');
  // The Vue template prefixes a few components to avoid clashing with HTML elements (AppButton).
  if (/^App[A-Z]/.test(stem)) stem = stem.slice(3);
  return stem
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1-$2')
    .replace(/[_\s]+/g, '-')
    .toLowerCase();
}

function titleOf(name: string): string {
  const words = name.split('-').join(' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/**
 * The comment a file starts with, on one line, cut after its last sentence that ends within `max` characters, even a
 * short first one; cut with "…" only when its first sentence is longer than that. `Infinity` keeps it whole.
 */
export function leadingComment(text: string, max = 200): string {
  const lines = text.split(/\r?\n/);
  let body = '';
  const first = lines.findIndex((l) => l.trim() !== '');
  if (first < 0) return '';
  const head = lines[first]!.trim();
  if (head.startsWith('//')) {
    const out: string[] = [];
    for (const l of lines.slice(first)) {
      if (!l.trim().startsWith('//')) break;
      out.push(l.trim().replace(/^\/\/\s?/, ''));
    }
    body = out.join(' ');
  } else if (head.startsWith('<!--')) {
    const end = text.indexOf('-->');
    if (end > 0) body = text.slice(text.indexOf('<!--') + 4, end);
  } else if (head.startsWith('/*')) {
    const end = text.indexOf('*/');
    if (end > 0) body = text.slice(text.indexOf('/*') + 2, end).replace(/^\s*\*\s?/gm, '');
  }
  body = body.replace(/\s+/g, ' ').trim();
  if (body.length <= max) return body;
  const cut = body.slice(0, max).lastIndexOf('. ');
  return cut > 10 ? body.slice(0, cut + 1) : `${body.slice(0, max - 3)}…`;
}

/**
 * The description of a component file: the comment its code starts with. In a Vue or Svelte file, that is the
 * comment that opens one of its <script> blocks (a Svelte file may start with a `module` block of types). A quoted
 * attribute may hold a ">" (`generic="Row extends Record<string, unknown>"`).
 */
export function componentDescription(text: string, max = 200): string {
  const scripts = [...text.matchAll(/<script\b(?:[^>"']|"[^"]*"|'[^']*')*>/g)];
  for (const m of scripts) {
    const found = leadingComment(text.slice(m.index! + m[0].length), max);
    if (found) return found;
  }
  return scripts.length ? '' : leadingComment(text, max);
}

/** The module specifiers a source file imports, in order. */
export function importsOf(text: string, file: string): string[] {
  const found: string[] = [];
  const add = (s: string | undefined) => {
    if (s && !found.includes(s)) found.push(s);
  };
  if (file.endsWith('.css')) {
    for (const m of text.matchAll(/@import\s+(?:url\()?\s*['"]([^'"]+)['"]/g)) add(m[1]);
    return found;
  }
  for (const m of text.matchAll(/\bfrom\s*['"]([^'"\n]+)['"]/g)) add(m[1]);
  for (const m of text.matchAll(/(?:^|[;\s])import\s*['"]([^'"\n]+)['"]/g)) add(m[1]);
  for (const m of text.matchAll(/\bimport\(\s*['"]([^'"\n]+)['"]\s*\)/g)) add(m[1]);
  return found;
}

/** The npm package a bare specifier names: "@base-ui/react/button" -> "@base-ui/react". */
export function packageOf(spec: string): string {
  const parts = spec.split('/');
  return spec.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0]!;
}

function isFile(path: string): boolean {
  return existsSync(path) && statSync(path).isFile();
}

/**
 * The template file an import points to, or null for an npm package. `from` is the importing file,
 * relative to the template.
 */
export function resolveImport(templateDir: string, from: string, spec: string, aliases: Record<string, string>): string | null | undefined {
  let base: string | null = null;
  if (spec.startsWith('./') || spec.startsWith('../')) base = posix.normalize(posix.join(posix.dirname(from), spec));
  else {
    for (const [prefix, folder] of Object.entries(aliases)) {
      if (spec.startsWith(prefix)) {
        base = posix.normalize(posix.join(folder, spec.slice(prefix.length)));
        break;
      }
    }
  }
  if (base === null) return null;
  for (const ext of CANDIDATE_EXT) {
    if (isFile(join(templateDir, base + ext))) return base + ext;
  }
  // TypeScript names a module by the file it compiles to: "./ui.js" is ui.ts or ui.tsx.
  const compiled = /\.([cm]?)jsx?$/.exec(base);
  if (compiled) {
    const stem = base.slice(0, compiled.index);
    for (const ext of [`.${compiled[1]}ts`, '.tsx']) if (isFile(join(templateDir, stem + ext))) return stem + ext;
  }
  return undefined;
}

export class Catalog {
  constructor(readonly components: ReadonlyMap<string, Component>) {}

  get size(): number {
    return this.components.size;
  }

  /** A component by name or alias, ignoring case ("CodeBlock", "code-block", "codeblock"). */
  find(query: string): Component | undefined {
    const direct = this.components.get(query) ?? this.components.get(componentName(query));
    if (direct) return direct;
    const loose = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
    const q = loose(query);
    for (const c of this.components.values()) {
      if (loose(c.name) === q || c.aliases.some((a) => loose(a) === q)) return c;
    }
    return undefined;
  }

  /** Names that look like the query, for an error message. */
  suggest(query: string): string[] {
    const q = query.toLowerCase();
    return [...this.components.keys()].filter((n) => n.includes(q) || q.includes(n)).slice(0, 6);
  }

  closure(names: Iterable<string>): Closure {
    const seen = new Set<string>();
    const order: string[] = [];
    const visit = (name: string) => {
      if (seen.has(name)) return;
      seen.add(name);
      const c = this.components.get(name);
      if (!c) throw new CatalogError(`Unknown component "${name}"`, 'E_UNKNOWN_COMPONENT', { details: { component: name } });
      for (const r of c.requires) visit(r);
      order.push(name);
    };
    for (const n of names) visit(n);
    const files = new Set<string>();
    const npm = new Set<string>();
    for (const n of order) {
      const c = this.components.get(n)!;
      c.files.forEach((f) => files.add(f));
      c.npm.forEach((p) => npm.add(p));
    }
    return { components: order, files: [...files].sort(), npm: [...npm].sort() };
  }
}

/** Builds the catalog of a template: its scanned folder plus the components it lists by hand. */
export function loadCatalog(manifest: Manifest, templateDir: string): Catalog {
  const def: ComponentsDef = manifest.components ?? {};
  const aliases = def.aliases ?? {};
  const components = new Map<string, Component>();
  const fail = (msg: string): never => {
    throw new CatalogError(`${manifest.stack} components: ${msg}`);
  };

  // Every file of the scanned folder that matches the pattern is a component.
  const byFile = new Map<string, string>();
  if (def.dir) {
    const pattern = def.pattern ?? '*';
    const dirPath = join(templateDir, def.dir);
    if (!existsSync(dirPath)) fail(`folder "${def.dir}" does not exist`);
    for (const entry of readdirSync(dirPath, { withFileTypes: true })) {
      if (!entry.isFile() || !matches(pattern, entry.name)) continue;
      const file = posix.join(def.dir, entry.name);
      const name = componentName(entry.name);
      if (byFile.has(file)) continue;
      const clash = [...byFile.entries()].find(([, n]) => n === name);
      if (clash) fail(`${file} and ${clash[0]} both make the name "${name}"`);
      byFile.set(file, name);
    }
  }

  // A file a component lists by hand is that component's: a file that imports it needs the component.
  const listed = new Map<string, string>();
  for (const [name, item] of Object.entries(def.items ?? {})) {
    for (const f of item.files ?? []) if (!listed.has(f)) listed.set(f, name);
  }

  // The shared files and packages a file needs, following the imports of shared files.
  const scanFile = (file: string, files: Set<string>, requires: Set<string>, npm: Set<string>, seen: Set<string>) => {
    if (seen.has(file)) return;
    seen.add(file);
    if (!SCANNED.test(file)) return;
    const text = readFileSync(join(templateDir, file), 'utf8');
    for (const spec of importsOf(text, file)) {
      if (spec.startsWith('node:')) continue;
      const target = resolveImport(templateDir, file, spec, aliases);
      if (target === undefined) throw new CatalogError(`${manifest.stack} components: ${file} imports "${spec}", which is not a file of the template`);
      if (target === null) {
        npm.add(packageOf(spec));
        continue;
      }
      const other = byFile.get(target) ?? listed.get(target);
      if (other) {
        requires.add(other);
        continue;
      }
      files.add(target);
      scanFile(target, files, requires, npm, seen);
    }
  };

  for (const [file, name] of byFile) {
    const files = new Set<string>([file]);
    const requires = new Set<string>();
    const npm = new Set<string>();
    scanFile(file, files, requires, npm, new Set());
    requires.delete(name);
    const text = readFileSync(join(templateDir, file), 'utf8');
    const stem = posix.basename(file).replace(/\.[^.]+$/, '');
    components.set(name, {
      name,
      title: titleOf(name),
      description: componentDescription(text),
      file,
      files: [...files].sort(),
      requires: [...requires].sort(),
      npm: [...npm].sort(),
      // The file's own name finds it only where it differs from the name by more than case and hyphens (AppButton).
      aliases: stem.toLowerCase().replace(/[^a-z0-9]/g, '') === name.replace(/-/g, '') ? [] : [stem],
    });
  }

  // Hand-listed components and details for scanned ones.
  for (const [name, item] of Object.entries(def.items ?? {})) {
    if (!/^[a-z][a-z0-9-]*$/.test(name)) fail(`component name "${name}" must be lowercase kebab case`);
    const existing = components.get(name);
    if (existing) {
      if (item.files) fail(`"${name}" is found in ${def.dir}; list its files only for a component outside that folder`);
      if (item.title) existing.title = item.title;
      if (item.description) existing.description = item.description;
      existing.aliases.push(...(item.aliases ?? []));
      for (const r of item.requires ?? []) if (!existing.requires.includes(r)) existing.requires.push(r);
      // A native registry on an npm toolkit publishes a scanned component with the packages it declares (angular's and
      // solid's import cn, lucide or Kobalte), which its file's imports cannot say alone.
      if (item.packages) existing.packages = item.packages;
      continue;
    }
    if (!item.files?.length) fail(`"${name}" lists no files`);
    for (const f of item.files!) if (!isFile(join(templateDir, f))) fail(`"${name}": "${f}" is not a file of the template`);
    const files = new Set<string>(item.files);
    const requires = new Set<string>(item.requires ?? []);
    const npm = new Set<string>();
    for (const f of item.files!) scanFile(f, files, requires, npm, new Set());
    requires.delete(name);
    const main = item.files![0]!;
    components.set(name, {
      name,
      title: item.title ?? titleOf(name),
      description: item.description ?? leadingComment(readFileSync(join(templateDir, main), 'utf8')),
      file: main,
      files: [...files].sort(),
      requires: [...requires].sort(),
      npm: [...npm].sort(),
      aliases: item.aliases ?? [],
      ...(item.packages ? { packages: item.packages } : {}),
    });
  }

  for (const c of components.values()) {
    for (const r of c.requires) if (!components.has(r)) fail(`"${c.name}" requires unknown component "${r}"`);
    // An alias is another name: each once, never the component's own.
    c.aliases = [...new Set(c.aliases)].filter((a) => a !== c.name);
  }
  // Modules come first when a name is both.
  for (const name of components.keys()) {
    if (manifest.modules[name]) fail(`"${name}" is both a module and a component; rename one in the manifest`);
  }
  return new Catalog(new Map([...components.entries()].sort(([a], [b]) => a.localeCompare(b))));
}

/**
 * The modules that own a file. An empty list means the file belongs to every project (the core).
 * `when` conditions are not looked at: owning the file is enough to need the module.
 */
export function ownersOf(manifest: Manifest, file: string): string[] {
  const owners: string[] = [];
  for (const [module, def] of Object.entries(manifest.modules)) {
    for (const rule of def.files ?? []) {
      const path = typeof rule === 'string' ? rule : rule.path;
      if (matches(path, file) && !owners.includes(module)) owners.push(module);
    }
  }
  return owners;
}

/** The modules a component's files belong to (none for a core component). */
export function modulesOf(manifest: Manifest, catalog: Catalog, name: string): string[] {
  const c = catalog.components.get(name);
  return c ? ownersOf(manifest, c.file) : [];
}

/** Whether the selected modules already bring every file of these components. */
export function coveredBy(manifest: Manifest, closure: Closure, modules: readonly string[]): boolean {
  return closure.files.every((f) => {
    const owners = ownersOf(manifest, f);
    return owners.length === 0 || owners.some((o) => modules.includes(o));
  });
}

/** The condition name that holds when a project keeps a component: `component:<name>`. */
export function componentFlag(name: string): string {
  return `component:${name}`;
}

/**
 * The components a project keeps: those its modules bring (a module keeps all its components, the core keeps its
 * own), and those added one by one with the components they need. Sorted.
 */
export function keptComponents(manifest: Manifest, catalog: Catalog, modules: readonly string[], added: readonly string[] = []): string[] {
  const kept = new Set(catalog.closure(added.filter((c) => catalog.components.has(c))).components);
  for (const name of catalog.components.keys()) {
    if (!kept.has(name) && coveredBy(manifest, catalog.closure([name]), modules)) kept.add(name);
  }
  return [...kept].sort();
}
