// The native registry: the components of a native template (Rust and its toolkit crate) in Bodyshell's own item
// format (schema/registry-item.native.schema.json), for `create-bodyshell add` to install in any project of the
// same toolkit.
//
// An item is derived from the template itself. Whatever a component adds to a shared file sits in a block marked
// `@bodyshell:if component:<name>`: the lines a component keeps there, beyond what the components it needs keep,
// become its `register` insertions; those of a translation file become its `messages`; those of Cargo.toml are the
// crates its manifest declares (`check` compares them). The base item holds the files every component reads (theme,
// fonts, translation code), as a project with the required modules and none of the components has them, and of its
// translation files the texts those files show.
//
// Each item is read with exactly the components it is made of: a template whose components belong to its core keeps
// them all in every project it makes, and their blocks still tell them apart here.

import { readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { declaredCrates, parseDependency } from './cargo.js';
import { componentFlag, loadCatalog, ownersOf, type Catalog, type Component } from './components.js';
import { TemplateError } from './errors.js';
import { readExamples, type Example } from './examples.js';
import { hasComponentMarkers, isText, templateFiles } from './generate.js';
import { matches } from './glob.js';
import { closeModules, type ComponentPackages, type Manifest, type RegistryDef } from './manifest.js';
import { applyMarkers, keptLines } from './markers.js';

const HOMEPAGE = 'https://github.com/devohmycode/bodyshell';
const RAW = 'https://raw.githubusercontent.com/devohmycode/bodyshell/main';
export const NATIVE_ITEM_SCHEMA = `${RAW}/packages/create-bodyshell/schema/registry-item.native.schema.json`;
/** The name of the base item in every native registry. */
export const BASE_ITEM = 'base';

export interface NativeFile {
  path: string;
  content: string;
  target: string;
}

export interface NativeMessages {
  language: string;
  target: string;
  texts: Record<string, string>;
}

export interface Insertion {
  file: string;
  /** The line it goes after, trimmed; null for the start of the file. */
  anchor: string | null;
  line: string;
}

export interface NativeItem {
  $schema?: string;
  name: string;
  type: 'registry:ui' | 'registry:style';
  title: string;
  description: string;
  categories?: string[];
  toolkit: { crate: string; version: string };
  registryDependencies?: string[];
  packages?: ComponentPackages;
  messages?: NativeMessages[];
  register?: Insertion[];
  docs?: string;
  meta?: { template: string; module?: string; components?: string[] };
  files: NativeFile[];
}

export class NativeRegistryError extends TemplateError {}

// ------------------------------------------------------------------------------------------- TOML texts

const TOML_PAIR = /^\s*"((?:[^"\\]|\\.)*)"\s*=\s*"((?:[^"\\]|\\.)*)"\s*(?:#.*)?$/;

function unescapeToml(s: string): string {
  return s.replace(/\\(u[0-9a-fA-F]{4}|U[0-9a-fA-F]{8}|.)/g, (_, e: string) => {
    if (e[0] === 'u' || e[0] === 'U') return String.fromCodePoint(parseInt(e.slice(1), 16));
    return ({ n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', '"': '"', '\\': '\\' } as Record<string, string>)[e] ?? e;
  });
}

export function escapeToml(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\t/g, '\\t').replace(/\r/g, '\\r');
}

/** A `"English" = "translation"` line, or null for a blank line or a comment; throws on anything else. */
export function tomlText(line: string, where: string): [string, string] | null {
  if (!line.trim() || line.trim().startsWith('#')) return null;
  const m = TOML_PAIR.exec(line);
  if (!m) throw new NativeRegistryError(`${where}: "${line.trim()}" is not a "text" = "translation" line`);
  return [unescapeToml(m[1]!), unescapeToml(m[2]!)];
}

/** Every text of a TOML translation file, by its English text. */
export function tomlTexts(text: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const line of text.split(/\r?\n/)) {
    const m = TOML_PAIR.exec(line);
    if (m) out.set(unescapeToml(m[1]!), unescapeToml(m[2]!));
  }
  return out;
}

// ------------------------------------------------------------------------------------------- gettext texts

function unescapePo(s: string): string {
  return s.replace(/\\(.)/g, (_, e: string) => ({ n: '\n', t: '\t', r: '\r', '"': '"', '\\': '\\' } as Record<string, string>)[e] ?? e);
}

export function escapePo(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\t/g, '\\t').replace(/\r/g, '\\r');
}

/**
 * Every text of a gettext catalogue (`.po`), by its English text (`msgid` to `msgstr`), its header left out. With
 * `where`, an entry with a context or plural forms, which an item cannot carry, is an error; without, it is skipped.
 */
export function poTexts(text: string, where?: string): Map<string, string> {
  const out = new Map<string, string>();
  let entry: Record<string, string> = {};
  let field = '';
  const flush = () => {
    const odd = 'msgctxt' in entry || 'msgid_plural' in entry;
    if (odd && where) throw new NativeRegistryError(`${where}: "${entry.msgid ?? ''}" has a context or plural forms, which a registry item cannot carry`);
    if (!odd && entry.msgid) out.set(entry.msgid, entry.msgstr ?? '');
    entry = {};
  };
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const m = /^([a-z_]+(?:\[\d+\])?)\s+"((?:[^"\\]|\\.)*)"$/.exec(line);
    const more = /^"((?:[^"\\]|\\.)*)"$/.exec(line);
    if (m) {
      if ((m[1] === 'msgid' || m[1] === 'msgctxt') && 'msgid' in entry) flush();
      field = m[1]!;
      entry[field] = (entry[field] ?? '') + unescapePo(m[2]!);
    } else if (more && field) entry[field] += unescapePo(more[1]!);
    else if (where) throw new NativeRegistryError(`${where}: "${line}" is not a line of a gettext catalogue`);
  }
  flush();
  return out;
}

/** How a translation file holds its texts: TOML pairs (`locales/fr.toml`) or a gettext catalogue (`.po`). */
export function textsFormat(path: string): 'toml' | 'po' | null {
  return path.endsWith('.toml') ? 'toml' : path.endsWith('.po') ? 'po' : null;
}

/** The texts of a translation file, by their English text. */
export function textsOf(path: string, text: string): Map<string, string> {
  return textsFormat(path) === 'po' ? poTexts(text) : tomlTexts(text);
}

/**
 * The language of a translation file: the folder above `LC_MESSAGES` for gettext (`locales/fr/LC_MESSAGES/app.po`),
 * else its own name (`locales/fr.toml`).
 */
export function languageOf(path: string): string {
  const parts = path.split('/');
  const at = parts.lastIndexOf('LC_MESSAGES');
  return at > 0 ? parts[at - 1]! : posix.basename(path).replace(/\.[^.]+$/, '');
}

/** In a target, `{slug}` stands for the project's package name (Cargo.toml's), as a file named after it needs. */
export const SLUG = '{slug}';

// ------------------------------------------------------------------------------------------- versions

function parseVersion(v: string): [number, number, number] | null {
  const m = /^(\d+)(?:\.(\d+))?(?:\.(\d+))?/.exec(v.trim());
  return m ? [Number(m[1]), Number(m[2] ?? 0), Number(m[3] ?? 0)] : null;
}

/** Whether a version satisfies a Cargo requirement written as a version (caret: "0.3.0" takes 0.3.x from 0.3.0 on), or "=x.y.z". */
export function accepts(requirement: string, version: string): boolean {
  const exact = requirement.trim().startsWith('=');
  const req = parseVersion(requirement.trim().replace(/^[\^=]/, ''));
  const v = parseVersion(version);
  if (!req || !v) return false;
  if (exact) return req.every((n, i) => n === v[i]);
  const notBelow = v[0] !== req[0] ? v[0] > req[0] : v[1] !== req[1] ? v[1] > req[1] : v[2] >= req[2];
  if (!notBelow) return false;
  if (req[0] > 0) return v[0] === req[0];
  if (req[1] > 0) return v[0] === 0 && v[1] === req[1];
  return v[0] === 0 && v[1] === 0 && v[2] === req[2];
}

// ------------------------------------------------------------------------------------------- the builder

type NativeRegistryDef = RegistryDef & { toolkit: { crate: string; version: string }; base: NonNullable<RegistryDef['base']> };

class NativeRegistryBuilder {
  private readonly def: NativeRegistryDef;
  private readonly catalog: Catalog;
  private readonly files: string[];
  private readonly texts = new Map<string, string>();
  private readonly baseModules: string[];

  constructor(
    private readonly manifest: Manifest,
    private readonly templateDir: string,
  ) {
    const def = manifest.components?.registry;
    if (def?.format !== 'native' || !def.toolkit || !def.base) throw new NativeRegistryError(`${manifest.stack}: no native registry in the manifest`);
    this.def = def as NativeRegistryDef;
    this.catalog = loadCatalog(manifest, templateDir);
    if (this.catalog.components.has(BASE_ITEM)) this.fail(`"${BASE_ITEM}" is the base item's name: rename the component`);
    this.files = templateFiles(templateDir, manifest);
    this.baseModules = closeModules(manifest, []);
  }

  private fail(msg: string): never {
    throw new NativeRegistryError(`${this.manifest.stack} registry: ${msg}`);
  }

  private read(file: string): string {
    let text = this.texts.get(file);
    if (text === undefined) {
      text = readFileSync(join(this.templateDir, file), 'utf8').replace(/\r\n/g, '\n');
      this.texts.set(file, text);
    }
    return text;
  }

  private isMessages(file: string): boolean {
    return (this.manifest.components?.messages ?? []).some((g) => matches(g, file));
  }

  /**
   * Where a file of the template lands in a project: the path the manifest renames it to, `{slug}` standing for the
   * package's name (a gettext catalogue is named after it), else its own path.
   */
  private target(file: string): string {
    const to = this.manifest.identity.renames?.find((r) => r.from === file)?.to ?? file;
    const other = /\{(?!slug\})[^}]*\}/.exec(to);
    if (other) this.fail(`"${file}" is renamed to "${to}": a target may name only ${SLUG}, the package's name`);
    return to;
  }

  /**
   * What the markers test for a project with these modules and these components, those they need included, and no
   * other: not the components the modules bring, which would be all of them where they belong to the core.
   */
  private selection(modules: string[], components: string[]): Set<string> {
    return new Set([...modules, ...this.catalog.closure(components).components.map(componentFlag)]);
  }

  /** The template's Cargo.toml asks for the toolkit the registry names. */
  private checkToolkit(): void {
    const { crate, version } = this.def.toolkit;
    const cargo = this.files.find((f) => f === 'Cargo.toml');
    if (!cargo) this.fail('no Cargo.toml at the root of the template');
    const found = [...declaredCrates(this.read(cargo)).values()].find((d) => (d.package ?? d.name) === crate);
    if (!found) this.fail(`Cargo.toml does not depend on the toolkit "${crate}" that components.registry.toolkit names`);
    if (found.version !== version) this.fail(`Cargo.toml asks for ${crate} ${found.version}, components.registry.toolkit says ${version}`);
  }

  private base(): NativeItem {
    const base = this.def.base;
    const selected = this.selection(this.baseModules, []);
    const files: NativeFile[] = [];
    const translations: { path: string; content: string }[] = [];
    for (const path of base.files) {
      if (!this.files.includes(path) || !isText(join(this.templateDir, path))) this.fail(`base: "${path}" is not a text file of the template`);
      const content = applyMarkers(this.read(path), selected, path) ?? this.read(path);
      // A translation file is merged into the project's, not copied over it.
      if (this.isMessages(path) && textsFormat(path)) translations.push({ path, content });
      else files.push({ path, content, target: this.target(path) });
    }
    // Of a translation file, the texts the base's files show: the rest belong to the template's pages. The entry stays
    // when none is left, so that the installer makes the file the base's code reads. A text quoted in a comment is not
    // shown.
    const code = files.map((f) =>
      f.content
        .split('\n')
        .filter((l) => !/^\s*(\/\/|\/\*|\*|#(?!\[))/.test(l))
        .join('\n'),
    );
    const shown = (en: string) => code.some((c) => c.includes(`"${escapeToml(en)}"`));
    const messages: NativeMessages[] = translations.map(({ path, content }) => ({
      language: languageOf(path),
      target: this.target(path),
      texts: Object.fromEntries([...textsOf(path, content)].filter(([en]) => shown(en))),
    }));
    return {
      $schema: NATIVE_ITEM_SCHEMA,
      name: BASE_ITEM,
      type: 'registry:style',
      title: base.title ?? `${this.manifest.title} base`,
      description: base.description ?? `What every ${this.manifest.title} component reads: the theme, the fonts and the translations.`,
      toolkit: this.def.toolkit,
      ...(base.packages ? { packages: base.packages } : {}),
      ...(messages.length ? { messages } : {}),
      ...(base.docs ? { docs: base.docs } : {}),
      meta: { template: this.manifest.stack },
      files,
    };
  }

  private item(c: Component): NativeItem {
    const closure = this.catalog.closure([c.name]);
    const others = closure.components.filter((n) => n !== c.name);
    const otherFiles = new Set(this.catalog.closure(others).files);
    // The modules of every file the component needs, so that only component blocks tell the two states apart.
    const modules = closeModules(this.manifest, [...this.baseModules, ...closure.files.flatMap((f) => ownersOf(this.manifest, f))]);
    const before = this.selection(modules, others);
    const after = this.selection(modules, closure.components);

    const register: Insertion[] = [];
    const messages = new Map<string, Record<string, string>>();
    // The lines a component adds to a gettext catalogue, read together once its file is done: an entry spans several.
    const catalogues = new Map<string, string[]>();
    for (const file of this.files) {
      if (!isText(join(this.templateDir, file))) continue;
      const text = this.read(file);
      if (!hasComponentMarkers(text)) continue;
      const lines = text.split('\n');
      const was = keptLines(text, before, file);
      const is = keptLines(text, after, file);
      let anchor: string | null = null;
      lines.forEach((line, i) => {
        if (was[i] && !is[i]) this.fail(`${c.name}: keeping it drops line ${i + 1} of ${file}; a component's block may only add lines`);
        const added = is[i] && !was[i];
        if (added) {
          const where = `${c.name}: ${file}:${i + 1}`;
          if (this.isMessages(file)) {
            const format = textsFormat(file);
            if (!format) this.fail(`${where}: only TOML ("text" = "translation") and gettext (.po) translation files are read`);
            if (format === 'po') catalogues.set(file, [...(catalogues.get(file) ?? []), line]);
            const pair = format === 'toml' ? tomlText(line, where) : null;
            if (pair) messages.set(file, { ...(messages.get(file) ?? {}), [pair[0]]: pair[1] });
          } else if (posix.basename(file) === 'Cargo.toml') {
            // The crates come from the manifest's declaration, which check compares with these lines.
            if (line.trim() && !line.trim().startsWith('#') && !parseDependency(line)) this.fail(`${where}: a component's block of Cargo.toml holds only dependencies`);
          } else if (line.trim()) register.push({ file: this.target(file), anchor, line });
        }
        if (is[i] && line.trim()) anchor = line.trim();
      });
    }
    for (const [file, added] of catalogues) {
      const texts = poTexts(added.join('\n'), `${c.name}: ${file}`);
      if (texts.size) messages.set(file, Object.fromEntries(texts));
    }

    const own = c.files.filter((f) => !otherFiles.has(f));
    const files = own.map((path) => ({ path, content: applyMarkers(this.read(path), after, path) ?? this.read(path), target: this.target(path) }));
    const module = ownersOf(this.manifest, c.file)[0] ?? 'core';
    const texts = [...messages.entries()].map(([file, t]) => ({ language: languageOf(file), target: this.target(file), texts: t }));
    return {
      $schema: NATIVE_ITEM_SCHEMA,
      name: c.name,
      type: 'registry:ui',
      title: c.title,
      description: c.description || `${c.title}, from the Bodyshell ${this.manifest.stack} template.`,
      categories: [module],
      toolkit: this.def.toolkit,
      registryDependencies: [BASE_ITEM, ...c.requires],
      ...(c.packages ? { packages: c.packages } : {}),
      ...(texts.length ? { messages: texts } : {}),
      ...(register.length ? { register } : {}),
      docs: `${c.title} is in ${c.file}. Its page: ${HOMEPAGE}/blob/main/registry/${this.manifest.stack}/docs/${c.name}.md`,
      meta: { template: this.manifest.stack, module, components: others },
      files,
    };
  }

  private page(item: NativeItem, examples: Map<string, Example[]>): string {
    const { crate, version } = this.def.toolkit;
    const out = [`# ${item.title}`, '', item.description, '', '## Installing', '', '```bash'];
    out.push(`npx create-bodyshell add ${item.name}                 # in a project made by create-bodyshell (${this.manifest.stack})`);
    out.push(`npx create-bodyshell add ${RAW}/registry/${this.manifest.stack}/${item.name}.json   # in any ${crate} ${version} project`);
    out.push('```', '');
    if (item.name !== BASE_ITEM) out.push(`In a project not made by create-bodyshell, the [base item](${BASE_ITEM}.md) comes first.`, '');
    out.push('## What it brings', '');
    for (const f of item.files) out.push(`- \`${f.target}\``);
    const others = (item.registryDependencies ?? []).filter((n) => n !== BASE_ITEM);
    if (others.length) out.push(`- the components it uses: ${others.map((n) => `[${n}](${n}.md)`).join(', ')}`);
    for (const [ecosystem, list] of Object.entries(item.packages ?? {})) {
      for (const p of list ?? []) out.push(`- ${ecosystem === 'cargo' ? 'the crate' : `the ${ecosystem} package`} \`${p.name}\` ${p.version}${p.features?.length ? ` (${p.features.join(', ')})` : ''}`);
    }
    for (const m of item.messages ?? []) {
      const n = Object.keys(m.texts).length;
      out.push(`- ${n} ${n === 1 ? 'text' : 'texts'} in \`${m.target}\``);
    }
    for (const r of item.register ?? []) out.push(`- \`${r.line.trim()}\` in \`${r.file}\``);
    out.push('');
    const shown = examples.get(item.name) ?? [];
    if (shown.length) {
      out.push('## Example', '');
      const fence = (file: string) => (file.endsWith('.rs') ? 'rust' : (file.split('.').pop() ?? ''));
      for (const e of shown) out.push(`From \`${e.file}\`, line ${e.line}:`, '', '```' + fence(e.file), e.code.replace(/\n+$/, ''), '```', '');
    }
    return out.join('\n');
  }

  build(): Map<string, string> {
    this.checkToolkit();
    const items = [this.base(), ...[...this.catalog.components.values()].map((c) => this.item(c))];
    const examples = readExamples(this.manifest, this.templateDir);
    const out = new Map<string, string>();
    for (const item of items) {
      out.set(`${item.name}.json`, JSON.stringify(item, null, 2) + '\n');
      out.set(`docs/${item.name}.md`, this.page(item, examples));
    }
    const index = {
      name: this.def.name,
      homepage: HOMEPAGE,
      toolkit: this.def.toolkit,
      items: items.map((i) => ({
        name: i.name,
        type: i.type,
        title: i.title,
        description: i.description,
        ...(i.categories ? { categories: i.categories } : {}),
        ...(i.registryDependencies ? { registryDependencies: i.registryDependencies } : {}),
      })),
    };
    out.set('registry.json', JSON.stringify(index, null, 2) + '\n');
    return out;
  }
}

/** The files of a native registry, by path: an item and a page per component, the base item, and registry.json. */
export function buildNativeRegistry(manifest: Manifest, templateDir: string): Map<string, string> {
  return new NativeRegistryBuilder(manifest, templateDir).build();
}
