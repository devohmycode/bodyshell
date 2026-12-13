// The native registry: the components of a native template (Rust and its toolkit crate, Python and its toolkit's
// distribution, .NET and its toolkit's NuGet package, Dart and its SDK, Go and its toolkit's module, Node and its
// toolkit's npm package, C++ and the toolkit CMake fetches) in Bodyshell's own item
// format (schema/registry-item.native.schema.json), for `create-bodyshell add` to install in any project of the
// same toolkit.
//
// An item is derived from the template itself. Whatever a component adds to a shared file sits in a block marked
// `@bodyshell:if component:<name>`: the lines a component keeps there, beyond what the components it needs keep,
// become its `register` insertions; those of a translation file become its `messages`; those of Cargo.toml,
// pyproject.toml or go.mod are the packages its manifest declares (`check` compares them; package.json holds no
// marker, so the npm packages it declares are compared with those its files import). Paths go through the identity's
// renames with their names left as placeholders (`src/{snake}/theme.py`), which the installer fills from the project. The base item holds the files every component reads (theme,
// fonts, translation code), as a project with the required modules and none of the components has them, and of its
// translation files the texts those files show.
//
// A JSON translation file (texts by key, every language in its own file) holds no marker: the manifest lists the keys
// that hold each component's texts (`messageKeys`), and the base's, and an item carries what is under them in each file.
//
// Each item is read with exactly the components it is made of: a template whose components belong to its core keeps
// them all in every project it makes, and their blocks still tell them apart here.

import { readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { projectPath } from './add.js';
import { declaredCrates, lockedVersions, parseDependency } from './cargo.js';
import { CMAKE_LISTS, cmakeVersions } from './cmake.js';
import { componentFlag, loadCatalog, ownersOf, type Catalog, type Component } from './components.js';
import { TemplateError } from './errors.js';
import { readExamples, type Example } from './examples.js';
import { hasComponentMarkers, isText, templateFiles, withIdentity } from './generate.js';
import { matches } from './glob.js';
import { GO_MOD, parseRequirement, requirements } from './gomod.js';
import { closeModules, type ComponentPackages, type Manifest, type NativeToolkit, type RegistryDef } from './manifest.js';
import { applyMarkers, keptLines } from './markers.js';
import type { AppNames } from './names.js';
import { npmAccepts, npmDependencies } from './npm.js';
import { centrallyManaged, nugetItems, nugetKey, PACKAGES_PROPS, parseNugetLine, requestedVersion } from './nuget.js';
import { environmentConstraint, environmentKey, lowestVersion } from './pubspec.js';
import { declaredRequirements, normalizeName } from './pyproject.js';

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
  /** The texts are keyed by their dotted TOML key (`control.on` is `on` under `[control]`), not by their English. */
  keyed?: boolean;
  /** The JSON file keeps each text under its whole dotted key (`"common.on": "On"`), not in groups. */
  flat?: boolean;
  /** The TypeScript catalogue sorts its texts in groups: `ui.dialog.close` is `close` in `dialog` in `ui`. */
  nested?: boolean;
}

export interface Insertion {
  file: string;
  /** The line it goes after, trimmed; null for the start of the file. */
  anchor: string | null;
  line: string;
  /**
   * The line continues the block of the one before it, its anchor: a block goes in whole, or is left alone when the
   * file has it whole. Without it, the line is a block of its own.
   */
  continues?: true;
}

export interface NativeItem {
  $schema?: string;
  name: string;
  type: 'registry:ui' | 'registry:style';
  title: string;
  description: string;
  categories?: string[];
  toolkit: NativeToolkit;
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

// ------------------------------------------------------------------------------------------- JSON texts

/**
 * Whether a JSON translation file is flat: its texts at the top, each under its whole dotted key
 * (`"common.on": "On"`, as avalonia's `Assets/i18n/en.json`), rather than in groups (`{ "common": { "on": "On" } }`).
 */
export function isFlatJson(data: unknown): boolean {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
  const entries = Object.entries(data);
  return entries.some(([k]) => k.includes('.')) && entries.every(([, v]) => typeof v === 'string');
}

/**
 * The texts under one key (a dotted path) of a JSON translation file, by their own dotted path; undefined when the file
 * has no such key. In a flat file, the key is a text's whole key, or the start of several (`common` for `common.on`).
 */
export function jsonKeyTexts(data: unknown, key: string, where: string): Record<string, string> | undefined {
  const out: Record<string, string> = {};
  const walk = (node: unknown, path: string) => {
    if (typeof node === 'string') out[path] = node;
    else if (node && typeof node === 'object' && !Array.isArray(node)) for (const [k, v] of Object.entries(node)) walk(v, `${path}.${k}`);
    else throw new NativeRegistryError(`${where}: "${path}" is neither a text nor a group of texts`);
  };
  if (isFlatJson(data)) {
    for (const [k, v] of Object.entries(data as Record<string, string>)) if (k === key || k.startsWith(`${key}.`)) out[k] = v;
    return Object.keys(out).length ? out : undefined;
  }
  let node: unknown = data;
  for (const part of key.split('.')) node = node && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined;
  if (node === undefined) return undefined;
  walk(node, key);
  return out;
}

/** The texts under each of these keys (dotted paths) of a JSON translation file, by their own dotted path. */
export function jsonTexts(data: unknown, keys: string[], where: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of keys) {
    const texts = jsonKeyTexts(data, key, where);
    if (!texts) throw new NativeRegistryError(`${where}: no key "${key}"`);
    Object.assign(out, texts);
  }
  return out;
}

// ------------------------------------------------------------------------------------------- TOML texts by key

const TABLE = /^\s*\[([^\[\]]+)\]\s*(?:#.*)?$/;
const KEYED_PAIR = /^\s*([A-Za-z0-9_-]+|"(?:[^"\\]|\\.)*")\s*=\s*"((?:[^"\\]|\\.)*)"\s*(?:#.*)?$/;

/** Whether a translation file keys its texts (`[control]` then `on = "On"`) rather than by their English text. */
export function isKeyedToml(text: string): boolean {
  return text.split(/\r?\n/).some((l) => TABLE.test(l) || /^\s*[A-Za-z0-9_-]+\s*=/.test(l));
}

const keyOf = (raw: string) => (raw.startsWith('"') ? unescapeToml(raw.slice(1, -1)) : raw);

/** Every text of a keyed TOML translation file, by its dotted key. */
export function keyedTexts(text: string): Map<string, string> {
  const out = new Map<string, string>();
  let table = '';
  for (const line of text.split(/\r?\n/)) {
    const t = TABLE.exec(line);
    if (t) table = t[1]!.trim();
    const m = t ? null : KEYED_PAIR.exec(line);
    if (m) out.set(table ? `${table}.${keyOf(m[1]!)}` : keyOf(m[1]!), unescapeToml(m[2]!));
  }
  return out;
}

/**
 * A keyed TOML translation file with the texts it lacks: each after the last text of its table, or in a table added at
 * the end. Returns the text and how many were added.
 */
export function mergeKeyedTexts(text: string, texts: Record<string, string>): { text: string; added: number } {
  const have = keyedTexts(text);
  const missing = Object.entries(texts).filter(([key]) => !have.has(key));
  if (!missing.length) return { text, added: 0 };
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text ? text.replace(/\r?\n$/, '').split(/\r?\n/) : [];
  for (const [key, value] of missing) {
    const dot = key.lastIndexOf('.');
    const table = dot < 0 ? '' : key.slice(0, dot);
    const leaf = key.slice(dot + 1);
    const line = `${/^[A-Za-z0-9_-]+$/.test(leaf) ? leaf : `"${escapeToml(leaf)}"`} = "${escapeToml(value)}"`;
    const start = table ? lines.findIndex((l) => TABLE.exec(l)?.[1]!.trim() === table) : -1;
    if (table && start < 0) {
      if (lines.length && lines.at(-1)!.trim()) lines.push('');
      lines.push(`[${table}]`, line);
      continue;
    }
    // After the table's last text (the file's top keys: before the first table).
    let at = start + 1;
    for (let i = start + 1; i < lines.length && !TABLE.test(lines[i]!); i++) if (KEYED_PAIR.test(lines[i]!)) at = i + 1;
    lines.splice(at, 0, line);
  }
  return { text: lines.join(eol) + eol, added: missing.length };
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

// ------------------------------------------------------------------------------------------- .resw texts

function unescapeXml(s: string): string {
  return s.replace(/&(#x[0-9a-fA-F]+|#\d+|lt|gt|amp|quot|apos);/g, (_, e: string) =>
    e[0] === '#' ? String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ({ lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" } as Record<string, string>)[e]!,
  );
}

export function escapeXml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

const RESW_DATA = /<data\b([^>]*?)(?:\/>|>([\s\S]*?)<\/data>)/g;

/**
 * Every text of a .resw (or .resx) file, by its name (`<data name="home.title"><value>…</value></data>`), the
 * resheaders left out. With `where`, a resource that is not a text (a `type` or a `mimetype`) is an error; without, it
 * is skipped.
 */
export function reswTexts(text: string, where?: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const m of text.matchAll(RESW_DATA)) {
    const name = /(?:^|\s)name\s*=\s*"([^"]*)"/.exec(m[1]!)?.[1];
    const value = /<value>([\s\S]*?)<\/value>|<value\s*\/>/.exec(m[2] ?? '');
    const odd = /(?:^|\s)(?:type|mimetype)\s*=/.test(m[1]!) || !value;
    if (odd && where) throw new NativeRegistryError(`${where}: "${name ?? ''}" is not a text, which a registry item cannot carry`);
    if (!odd && name) out.set(unescapeXml(name), unescapeXml(value![1] ?? ''));
  }
  return out;
}

// ------------------------------------------------------------------------------------------- TypeScript texts

const TS_STRING = `'(?:[^'\\\\]|\\\\.)*'|"(?:[^"\\\\]|\\\\.)*"`;
/** A text of a TypeScript catalogue, alone on its line: `'home.title': 'Welcome',` (the key may be a plain name). */
const TS_PAIR = new RegExp(`^\\s*(${TS_STRING}|[A-Za-z_$][\\w$]*)\\s*:\\s*(${TS_STRING})\\s*,?\\s*(?://.*)?$`);

function unescapeTs(quoted: string): string {
  return quoted.slice(1, -1).replace(/\\(u\{[0-9a-fA-F]+\}|u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|[\s\S])/g, (_, e: string) => {
    if (e[0] === 'u' && e.length > 1) return String.fromCodePoint(parseInt(e.replace(/[u{}]/g, ''), 16));
    if (e[0] === 'x' && e.length > 1) return String.fromCodePoint(parseInt(e.slice(1), 16));
    return ({ n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', v: '\v', '0': '\0' } as Record<string, string>)[e] ?? e;
  });
}

/**
 * A text as a TypeScript string: in the quotes given (single by default), in the other ones when it holds the given
 * quote and not the other.
 */
export function quoteTs(s: string, prefer: "'" | '"' = "'"): string {
  const other = prefer === "'" ? '"' : "'";
  const quote = s.includes(prefer) && !s.includes(other) ? other : prefer;
  const body = s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/\t/g, '\\t').replace(/\r/g, '\\r').split(quote).join(`\\${quote}`);
  return `${quote}${body}${quote}`;
}

/** The key and the text of a line of a TypeScript catalogue; null when the line is not a text. */
export function tsText(line: string): [string, string] | null {
  const m = TS_PAIR.exec(line);
  return m ? [/^['"]/.test(m[1]!) ? unescapeTs(m[1]!) : m[1]!, unescapeTs(m[2]!)] : null;
}

/** A line that opens a group of texts, alone on its line: `ui: {` (the key may be quoted). */
const TS_GROUP = new RegExp(`^\\s*(${TS_STRING}|[A-Za-z_$][\\w$]*)\\s*:\\s*\\{\\s*(?://.*)?$`);

/** What a line of a TypeScript catalogue is, and the groups of texts it stands in (`['ui', 'dialog']`). */
export interface TsLine {
  kind: 'open' | 'close' | 'text' | 'other';
  /** The groups around the line; for a line that opens a group, those around that group. */
  path: string[];
  /** A text's key, or the name of the group a line opens. */
  key?: string;
  text?: string;
}

/**
 * Reads a TypeScript catalogue line by line, its groups of texts (`ui: {` … `},`) followed: a line that ends with `{`
 * opens a block, one that starts with `}` closes the last one. A group is a block opened by a key alone on its line; a
 * text counts only outside any other block but the object that holds them all (not in a function's body).
 */
export function tsLines(lines: string[]): TsLine[] {
  // Each open block: the group's name, or null for another block (the catalogue's object, a function's body).
  const stack: (string | null)[] = [];
  const named = () => stack.filter((s): s is string => s !== null);
  const inTexts = () => stack.slice(1).every((s) => s !== null);
  return lines.map((line) => {
    const code = line.replace(/\s*\/\/.*$/, '').trim();
    const out: TsLine = { kind: 'other', path: named() };
    const closes = code.startsWith('}');
    if (closes) {
      stack.pop();
      out.kind = 'close';
      out.path = named();
    }
    const group = TS_GROUP.exec(line);
    if (group && inTexts()) {
      out.kind = 'open';
      out.path = named();
      out.key = /^['"]/.test(group[1]!) ? unescapeTs(group[1]!) : group[1]!;
      stack.push(out.key);
      return out;
    }
    if (code.endsWith('{')) {
      stack.push(null);
      return out;
    }
    const pair = closes ? null : tsText(line);
    if (pair && inTexts()) Object.assign(out, { kind: 'text', key: [...named(), pair[0]].join('.'), text: pair[1] });
    return out;
  });
}

/** Whether a TypeScript catalogue sorts its texts in groups (`ui: { dialog: { close: "Close" } }`). */
export function isNestedTs(text: string): boolean {
  return tsLines(text.split(/\r?\n/)).some((l) => l.kind === 'open');
}

/** Every text of a TypeScript catalogue, by its key: in a group, the dotted path of its groups and its own key. */
export function tsTexts(text: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const l of tsLines(text.split(/\r?\n/))) if (l.kind === 'text') out.set(l.key!, l.text!);
  return out;
}

/**
 * Where the object of texts of a TypeScript catalogue is: the line that opens it (`export const en = {`) and the line
 * that closes it (`}` at the start of a line); null when the module exports no such object.
 */
export function tsCatalogue(lines: string[]): { open: number; close: number } | null {
  const open = lines.findIndex((l) => /^export\s+(?:const\b.*=|default)\s*\{\s*$/.test(l));
  const close = open < 0 ? -1 : lines.findIndex((l, i) => i > open && /^\}/.test(l));
  return close < 0 ? null : { open, close };
}

/**
 * A TypeScript catalogue with the texts it lacks, each on a line before the one that closes its object, those it has
 * left alone. Returns the text and how many were added; null when it has no object of texts.
 */
export function mergeTsTexts(text: string, texts: Record<string, string>, nested = false): { text: string; added: number } | null {
  const have = tsTexts(text);
  const missing = Object.entries(texts).filter(([key]) => !have.has(key));
  if (!missing.length) return { text, added: 0 };
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.replace(/\r?\n$/, '').split(/\r?\n/);
  const at = tsCatalogue(lines);
  if (!at) return null;
  if (nested) return { text: mergeNestedTs(lines, at, missing).join(eol) + eol, added: missing.length };
  const indent = /^([ \t]+)\S/.exec(lines.slice(at.open + 1, at.close).find((l) => tsText(l)) ?? '')?.[1] ?? '  ';
  lines.splice(at.close, 0, ...missing.map(([key, value]) => `${indent}${quoteTs(key)}: ${quoteTs(value)},`));
  return { text: lines.join(eol) + eol, added: missing.length };
}

/**
 * The lines of a catalogue whose texts sit in groups, with these texts added by their dotted keys: each before the line
 * that closes its group, after the groups it lacks are opened there. The file's indentation and quotes are kept.
 */
function mergeNestedTs(lines: string[], at: { open: number; close: number }, missing: [string, string][]): string[] {
  const body = lines.slice(at.open + 1, at.close);
  const unit = /^([ \t]+)\S/.exec(body.find((l) => l.trim()) ?? '')?.[1] ?? '  ';
  const base = /^([ \t]*)/.exec(lines[at.open]!)![1]!;
  // The quotes the file writes its texts in, double ones when it has none yet (as Prettier writes them).
  const prefer = (lines.map((l) => TS_PAIR.exec(l)?.[2]![0]).find(Boolean) ?? '"') as "'" | '"';
  const name = (k: string) => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : quoteTs(k, prefer));
  for (const [key, value] of missing) {
    const parts = key.split('.');
    const info = tsLines(lines);
    // Down the groups the file has: the line that closes the deepest one found, and how deep it is.
    let close = lines.findIndex((l, i) => i > at.open && /^\}/.test(l));
    let depth = 0;
    let from = at.open;
    while (depth < parts.length - 1) {
      const path = parts.slice(0, depth);
      const open = info.findIndex((l, i) => i > from && i < close && l.kind === 'open' && l.key === parts[depth] && l.path.join('.') === path.join('.'));
      if (open < 0) break;
      // Its closing line: the first after it that closes a block back to the path around the group.
      close = info.findIndex((l, i) => i > open && l.kind === 'close' && l.path.join('.') === path.join('.'));
      from = open;
      depth++;
    }
    const pad = (d: number) => base + unit.repeat(d + 1);
    const added: string[] = [];
    for (let d = depth; d < parts.length - 1; d++) added.push(`${pad(d)}${name(parts[d]!)}: {`);
    added.push(`${pad(parts.length - 1)}${name(parts.at(-1)!)}: ${quoteTs(value, prefer)},`);
    for (let d = parts.length - 2; d >= depth; d--) added.push(`${pad(d)}},`);
    lines.splice(close, 0, ...added);
  }
  return lines;
}

// ------------------------------------------------------------------------------------------- C++ texts

const CPP_STRING = `"(?:[^"\\\\]|\\\\.)*"`;
/** A text of a C++ catalogue, alone on its line: `{"home.title", "Welcome"},`. */
const CPP_PAIR = new RegExp(`^\\s*\\{\\s*(${CPP_STRING})\\s*,\\s*(${CPP_STRING})\\s*\\}\\s*,?\\s*(?://.*)?$`);

function unescapeCpp(quoted: string): string {
  return quoted.slice(1, -1).replace(/\\(u[0-9a-fA-F]{4}|U[0-9a-fA-F]{8}|x[0-9a-fA-F]{1,2}|[\s\S])/g, (_, e: string) => {
    if ((e[0] === 'u' || e[0] === 'U' || e[0] === 'x') && e.length > 1) return String.fromCodePoint(parseInt(e.slice(1), 16));
    return ({ n: '\n', t: '\t', r: '\r', a: '\x07', b: '\b', f: '\f', v: '\v', '0': '\0' } as Record<string, string>)[e] ?? e;
  });
}

/** A text as a C++ string literal, in UTF-8 as it is. */
export function quoteCpp(s: string): string {
  return `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\t/g, '\\t').replace(/\r/g, '\\r')}"`;
}

/** The key and the text of a line of a C++ catalogue; null when the line is not a text. */
export function cppText(line: string): [string, string] | null {
  const m = CPP_PAIR.exec(line);
  return m ? [unescapeCpp(m[1]!), unescapeCpp(m[2]!)] : null;
}

/** Every text of a C++ catalogue, by its key. */
export function cppTexts(text: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const line of text.split(/\r?\n/)) {
    const pair = cppText(line);
    if (pair) out.set(pair[0], pair[1]);
  }
  return out;
}

/**
 * Where the texts of a C++ catalogue are: the line that opens the list of its texts, a declaration that ends with a
 * brace (`inline constexpr auto en = std::to_array<Text>({`), and the line that closes it (`});`, a `}` at the start of
 * a line); null when the header declares no such list.
 */
export function cppCatalogue(lines: string[]): { open: number; close: number } | null {
  const open = lines.findIndex((l) => !/^\s*\/\//.test(l) && /=.*\{\s*$/.test(l));
  const close = open < 0 ? -1 : lines.findIndex((l, i) => i > open && /^\}/.test(l));
  return close < 0 ? null : { open, close };
}

/**
 * A C++ catalogue with the texts it lacks, each on a line before the one that closes its list, those it has left
 * alone. Returns the text and how many were added; null when it has no list of texts.
 */
export function mergeCppTexts(text: string, texts: Record<string, string>): { text: string; added: number } | null {
  const have = cppTexts(text);
  const missing = Object.entries(texts).filter(([key]) => !have.has(key));
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.replace(/\r?\n$/, '').split(/\r?\n/);
  const at = cppCatalogue(lines);
  if (!at) return null;
  if (!missing.length) return { text, added: 0 };
  const indent = /^([ \t]+)\S/.exec(lines.slice(at.open + 1, at.close).find((l) => cppText(l)) ?? '')?.[1] ?? '    ';
  lines.splice(at.close, 0, ...missing.map(([key, value]) => `${indent}{${quoteCpp(key)}, ${quoteCpp(value)}},`));
  return { text: lines.join(eol) + eol, added: missing.length };
}

/**
 * How a translation file holds its texts: TOML pairs (`locales/fr.toml`), a gettext catalogue (`.po`), a .resw file
 * of WinUI (`Strings/fr-FR/Resources.resw`), keyed by name, a TypeScript module that exports an object of texts by
 * key (`src/i18n/fr.ts`), or a C++ header that declares a list of texts by key (`src/i18n/fr.hpp`).
 */
export function textsFormat(path: string): 'toml' | 'po' | 'resw' | 'ts' | 'cpp' | null {
  return path.endsWith('.toml')
    ? 'toml'
    : path.endsWith('.po')
      ? 'po'
      : path.endsWith('.resw')
        ? 'resw'
        : /\.[cm]?[jt]s$/.test(path)
          ? 'ts'
          : /\.(?:h|hh|hpp|hxx)$/.test(path)
            ? 'cpp'
            : null;
}

/** A catalogue that is a module of code (TypeScript, C++): the base item brings it as a file, and texts go into it by key. */
export function isCodeCatalogue(path: string): boolean {
  const format = textsFormat(path);
  return format === 'ts' || format === 'cpp';
}

/** The text and the line, then the place of the texts, of a catalogue that is a module of code. */
function codeCatalogue(path: string): { text: (line: string) => [string, string] | null; find: (lines: string[]) => { open: number; close: number } | null } {
  return textsFormat(path) === 'cpp' ? { text: cppText, find: cppCatalogue } : { text: tsText, find: tsCatalogue };
}

/** A catalogue of code with the texts it lacks (see mergeTsTexts, mergeCppTexts); null when it holds no list of texts. */
export function mergeCodeTexts(path: string, text: string, texts: Record<string, string>, nested = false): { text: string; added: number } | null {
  return textsFormat(path) === 'cpp' ? mergeCppTexts(text, texts) : mergeTsTexts(text, texts, nested);
}

/** The texts of a translation file, by their English text (by their name in a .resw file, by their key in a TypeScript or C++ one). */
export function textsOf(path: string, text: string): Map<string, string> {
  const format = textsFormat(path);
  return format === 'po' ? poTexts(text) : format === 'resw' ? reswTexts(text) : format === 'ts' ? tsTexts(text) : format === 'cpp' ? cppTexts(text) : tomlTexts(text);
}

/**
 * The language of a translation file: the folder above `LC_MESSAGES` for gettext (`locales/fr/LC_MESSAGES/app.po`),
 * the folder of a .resw file (`Strings/fr-FR/Resources.resw`), the last part of a JSON file's name (`fr.json`, and
 * `gallery.fr.json` for a module's own texts), else its own name (`locales/fr.toml`).
 */
export function languageOf(path: string): string {
  const parts = path.split('/');
  const at = parts.lastIndexOf('LC_MESSAGES');
  if (at > 0) return parts[at - 1]!;
  if (path.endsWith('.resw') && parts.length > 1) return parts.at(-2)!;
  if (path.endsWith('.json')) return posix.basename(path, '.json').split('.').at(-1)!;
  return posix.basename(path).replace(/\.[^.]+$/, '');
}

/**
 * In a target, `{slug}` stands for the project's package name (Cargo.toml's or pyproject.toml's), as a file named after
 * it needs. In the files of a Go item, it stands for the module's path, which a Go file imports the module's own
 * packages by (`{slug}/internal/theme`).
 */
export const SLUG = '{slug}';

/** In the files of a NuGet item, `{pascal}` stands for the project's root namespace, which its C# and XAML name. */
export const PASCAL = '{pascal}';

/** In the files of a pub item, `{snake}` stands for the package's name, which a Dart file imports it by (`package:{snake}/…`). */
export const SNAKE = '{snake}';

// ------------------------------------------------------------------------------------------- versions

function parseVersion(v: string): [number, number, number] | null {
  // A Go version starts with a `v` (v2.2.0).
  const m = /^v?(\d+)(?:\.(\d+))?(?:\.(\d+))?/.exec(v.trim());
  return m ? [Number(m[1]), Number(m[2] ?? 0), Number(m[3] ?? 0)] : null;
}

const compare = (a: number[], b: number[]) => a.map((n, i) => n - b[i]!).find((d) => d !== 0) ?? 0;

/** Whether a version satisfies one comparator: a bare version (Cargo's caret), ^, =, ==, >=, <=, >, <, != or ~=. */
function satisfies(comparator: string, v: [number, number, number]): boolean {
  const m = /^(\^|==|=|>=|<=|>|<|!=|~=)?\s*(.+)$/.exec(comparator.trim());
  const req = m ? parseVersion(m[2]!) : null;
  if (!m || !req) return false;
  const c = compare(v, req);
  switch (m[1]) {
    case '=':
    case '==':
      return c === 0;
    case '>=':
      return c >= 0;
    case '<=':
      return c <= 0;
    case '>':
      return c > 0;
    case '<':
      return c < 0;
    case '!=':
      return c !== 0;
    case '~=': {
      // ~=1.4.2 takes 1.4.x from 1.4.2 on; ~=1.4 takes 1.x from 1.4 on.
      const parts = m[2]!.split('.').length;
      return c >= 0 && (parts >= 3 ? v[0] === req[0] && v[1] === req[1] : v[0] === req[0]);
    }
    default:
      // A bare version or ^ (Cargo): from it on, below the next change of its first figure that is not 0.
      if (c < 0) return false;
      if (req[0] > 0) return v[0] === req[0];
      if (req[1] > 0) return v[0] === 0 && v[1] === req[1];
      return v[0] === 0 && v[1] === 0 && v[2] === req[2];
  }
}

/**
 * Whether a version satisfies a requirement: Cargo's ("0.3.0" takes 0.3.x from 0.3.0 on, "=x.y.z"), pip's
 * (">=6.12.1,<6.13"), comparators joined by commas all holding, a NuGet range ("[2.7.0,3.0.0)", "[2.7.0]"), or a Go
 * version ("v2.2.0" takes v2.x from v2.2.0 on, as Cargo reads 2.2.0).
 */
export function accepts(requirement: string, version: string): boolean {
  const v = parseVersion(version);
  const range = /^\s*([[(])\s*([^,\])]*?)\s*(?:,\s*([^\])]*?)\s*)?([\])])\s*$/.exec(requirement);
  if (range) {
    const [, open, low, high, close] = range;
    if (!v) return false;
    // [x] is x alone; a bound left empty is open.
    if (high === undefined) return open === '[' && close === ']' && !!low && satisfies(`=${low}`, v);
    return (!low || satisfies(`${open === '[' ? '>=' : '>'}${low}`, v)) && (!high || satisfies(`${close === ']' ? '<=' : '<'}${high}`, v));
  }
  const comparators = requirement.split(',').filter((c) => c.trim());
  return !!v && comparators.length > 0 && comparators.every((c) => satisfies(c, v));
}

/** Whether a toolkit's items accept a version, as its ecosystem reads a requirement: npm's ranges are its own. */
export function toolkitAccepts(toolkit: Pick<NativeToolkit, 'version' | 'ecosystem'>, version: string): boolean {
  return toolkit.ecosystem === 'npm' ? npmAccepts(toolkit.version, version) : accepts(toolkit.version, version);
}

/** The names of an app left as placeholders, which the installer fills from the project. */
const PLACEHOLDERS: AppNames = { name: '{name}', slug: '{slug}', snake: '{snake}', constant: '{constant}', pascal: '{pascal}', id: '{id}', initial: '{initial}' };

// ------------------------------------------------------------------------------------------- the builder

/** The language of a code block in a page, from the file the code comes from. */
function fence(file: string): string {
  const ext = posix.extname(file).slice(1);
  return ({ rs: 'rust', luau: 'lua', py: 'python', cs: 'csharp', hpp: 'cpp', h: 'cpp' } as Record<string, string>)[ext] ?? ext;
}

/** A style sheet (textual's TCSS), whose blocks of rules a page shows whole rather than line by line. */
const STYLE_SHEET = /\.(?:tcss|css)$/;

/** An item's registration lines as the blocks its component's marked blocks gave: a line that continues one joins it. */
function blocksOf(register: Insertion[]): { file: string; lines: string[] }[] {
  const blocks: { file: string; lines: string[] }[] = [];
  for (const r of register) {
    const last = blocks.at(-1);
    if (r.continues && last?.file === r.file) last.lines.push(r.line);
    else blocks.push({ file: r.file, lines: [r.line] });
  }
  return blocks;
}

type NativeRegistryDef = RegistryDef & { toolkit: NativeToolkit; base: NonNullable<RegistryDef['base']> };

class NativeRegistryBuilder {
  private readonly def: NativeRegistryDef;
  private readonly catalog: Catalog;
  private readonly files: string[];
  private readonly texts = new Map<string, string>();
  private readonly baseModules: string[];
  /** NuGet: the folder of the template's project file, which a project's folder stands for. */
  private projectRoot: string | null = null;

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
   * Where a file of the template lands in a project: through the identity's renames (`src/bodyshell` to
   * `src/{snake}`, `bodyshell.po` to `{slug}.po`), the names left as placeholders, which the installer fills from the
   * project: `{slug}` its package's name, `{snake}` its Python package.
   */
  private target(file: string): string {
    if (this.projectRoot !== null) {
      // NuGet: relative to the folder of the project file, where `add` runs.
      const root = projectPath(this.manifest, PLACEHOLDERS, this.projectRoot);
      const to = projectPath(this.manifest, PLACEHOLDERS, file);
      if (!to.startsWith(`${root}/`)) this.fail(`"${file}" is outside ${this.projectRoot}, the folder of the project file, where an item's files land`);
      return to.slice(root.length + 1);
    }
    const to = projectPath(this.manifest, PLACEHOLDERS, file);
    const other = /\{(?!(?:slug|snake)\})[^}]*\}/.exec(to);
    if (other) this.fail(`"${file}" is renamed to "${to}": a target may name only ${SLUG}, the package's name, and {snake}, its Python package`);
    return to;
  }

  /**
   * What the markers test for a project with these modules and these components, those they need included, and no
   * other: not the components the modules bring, which would be all of them where they belong to the core.
   */
  private selection(modules: string[], components: string[]): Set<string> {
    return new Set([...modules, ...this.catalog.closure(components).components.map(componentFlag)]);
  }

  /** Whether Cargo.toml takes a crate from git (`name = { git = "…", rev = "…" }`, under its name or `package`). */
  private fromGit(cargo: string, crate: string): boolean {
    return cargo.split('\n').some((line) => {
      const m = /^\s*([A-Za-z0-9_-]+)\s*=\s*\{(.*)\}\s*(?:#.*)?$/.exec(line);
      return !!m && /(?:^|[{,\s])git\s*=/.test(m[2]!) && ((/package\s*=\s*"([^"]+)"/.exec(m[2]!)?.[1] ?? m[1]) === crate);
    });
  }

  /**
   * What an item carries of a file of the template (its content, a registration line). NuGet: the project's root
   * namespace as `{pascal}`; pub: the package's name as `{snake}`; Go: the module's path as `{slug}`; the installer
   * fills them. Any other name of the app
   * (its display name, its slug) cannot be filled in a project not made by create-bodyshell, so an item's file must not
   * hold it; an npm item's file holds none at all.
   */
  private carried(file: string, text: string): string {
    if (this.def.toolkit.ecosystem === 'npm' || this.def.toolkit.ecosystem === 'cmake') {
      // npm, CMake: a Node or a C++ project has no name the installer fills, so an item's file names the app in no way.
      return withIdentity(this.manifest, PLACEHOLDERS, file, text, (find, replacement) => {
        if (replacement !== find) this.fail(`${file} holds "${find}", which a project names ${replacement}: an item's file may not name the app, which nothing fills in a project made otherwise`);
      });
    }
    const pub = this.def.toolkit.ecosystem === 'pub';
    const go = this.def.toolkit.ecosystem === 'go';
    if (this.projectRoot === null && !pub && !go) return text;
    const [allowed, what] = pub ? [SNAKE, "its package's name"] : go ? [SLUG, "its module's path"] : [PASCAL, 'its root namespace'];
    return withIdentity(this.manifest, PLACEHOLDERS, file, text, (find, replacement) => {
      if (replacement !== allowed && replacement !== find) this.fail(`${file} holds "${find}", which a project names ${replacement}: an item's file may name the app only by ${what} (${allowed})`);
    });
  }

  private readJson(file: string): unknown {
    try {
      return JSON.parse(this.read(file));
    } catch (e) {
      this.fail(`${file} is not JSON: ${(e as Error).message}`);
    }
  }

  /** An entry of texts for a JSON translation file: `flat` when the file keeps them under their whole keys. */
  private jsonEntry(file: string, texts: Record<string, string>): NativeMessages {
    return { language: languageOf(file), target: this.target(file), texts, ...(isFlatJson(this.readJson(file)) ? { flat: true as const } : {}) };
  }

  /**
   * The texts under these keys of the JSON translation files, by file. A language may spread its texts over several
   * files (avalonia's `en.json`, and `gallery.en.json` for a module's own): each key must be in a file of every
   * language, and a file that holds none of them is left out.
   */
  private jsonMessages(keys: string[], where: string): NativeMessages[] {
    const files = this.files.filter((f) => this.isMessages(f) && f.endsWith('.json'));
    if (keys.length && !files.length) this.fail(`${where}: messageKeys name keys of JSON translation files, and components.messages matches none`);
    if (!keys.length) return [];
    const found = files.map((file) => {
      const data = this.readJson(file);
      const texts: Record<string, string> = {};
      const keysThere = keys.filter((key) => {
        const t = jsonKeyTexts(data, key, `${where}: ${file}`);
        if (t) Object.assign(texts, t);
        return !!t;
      });
      return { file, texts, keysThere };
    });
    for (const language of new Set(files.map(languageOf))) {
      const there = new Set(found.filter((f) => languageOf(f.file) === language).flatMap((f) => f.keysThere));
      const missing = keys.find((k) => !there.has(k));
      if (missing) this.fail(`${where}: no JSON translation file in "${language}" has the key "${missing}"`);
    }
    return found.filter((f) => f.keysThere.length).map((f) => this.jsonEntry(f.file, f.texts));
  }

  /**
   * The template's project file that references the toolkit (NuGet), and the version it asks for: its reference's own,
   * else the one the Directory.Packages.props of its folder or one above sets.
   */
  private nugetProject(): { file: string; version: string | undefined } {
    const { crate } = this.def.toolkit;
    for (const file of this.files.filter((f) => f.endsWith('.csproj'))) {
      if (!nugetItems(this.read(file), 'PackageReference').has(nugetKey(crate))) continue;
      const props = this.files
        .filter((f) => posix.basename(f) === PACKAGES_PROPS && file.startsWith(posix.dirname(f) === '.' ? '' : `${posix.dirname(f)}/`))
        .sort((a, b) => b.length - a.length)[0];
      const text = props ? this.read(props) : null;
      return { file, version: requestedVersion(this.read(file), centrallyManaged(text) ? text : null, crate) ?? undefined };
    }
    this.fail(`no .csproj of the template references the toolkit "${crate}" that components.registry.toolkit names`);
  }

  /** The template's Cargo.toml (pyproject.toml, .csproj, pubspec.yaml, go.mod, package.json) asks for the toolkit the registry names. */
  private checkToolkit(): void {
    const { crate, version, ecosystem } = this.def.toolkit;
    if (ecosystem === 'cmake') {
      // The toolkit is what CMakeLists.txt fetches, at the version the registry names: its GIT_TAG's, or its URL's.
      if (!this.files.includes(CMAKE_LISTS)) this.fail('no CMakeLists.txt at the root of the template');
      const found = cmakeVersions(this.read(CMAKE_LISTS), crate);
      if (!found.length) this.fail(`CMakeLists.txt fetches no "${crate}" (FetchContent_Declare(${crate} …) with a GIT_TAG or a URL that names its version), the toolkit components.registry.toolkit names`);
      if (!found.includes(version)) this.fail(`CMakeLists.txt fetches ${crate} ${found.join(', ')}, components.registry.toolkit says ${version}`);
      return;
    }
    if (ecosystem === 'npm') {
      if (!this.files.includes('package.json')) this.fail('no package.json at the root of the template');
      const asked = npmDependencies(this.read('package.json')).get(crate);
      if (asked === undefined) this.fail(`package.json's dependencies do not name the toolkit "${crate}" that components.registry.toolkit names`);
      // The range as written, or a version the template pins that the items' range takes (`22.3.2` in `^22.3.0`).
      const pinned = /^=?\d+\.\d+\.\d+$/.test(asked.trim()) && npmAccepts(version, asked.trim().replace(/^=/, ''));
      if (asked !== version && !pinned) this.fail(`package.json asks for ${crate} ${asked}, components.registry.toolkit says ${version}`);
      return;
    }
    if (ecosystem === 'go') {
      // The toolkit is a module that go.mod requires, at the version the registry names: the lowest the items accept.
      if (!this.files.includes(GO_MOD)) this.fail('no go.mod at the root of the template');
      const found = requirements(this.read(GO_MOD)).get(crate);
      if (!found) this.fail(`go.mod does not require the toolkit "${crate}" that components.registry.toolkit names`);
      if (found.version !== version) this.fail(`go.mod requires ${crate} ${found.version}, components.registry.toolkit says ${version}`);
      return;
    }
    if (ecosystem === 'pub') {
      // The toolkit is an SDK that pubspec.yaml's environment asks for (`sdk: ^3.11.4` for dart): its lowest version
      // must be one the items accept.
      if (!this.files.includes('pubspec.yaml')) this.fail('no pubspec.yaml at the root of the template');
      const key = environmentKey(crate);
      const asked = environmentConstraint(this.read('pubspec.yaml'), key);
      const lowest = asked && lowestVersion(asked);
      if (!lowest) this.fail(`pubspec.yaml's environment gives ${key} no lowest version, and components.registry.toolkit names ${crate}`);
      if (!accepts(version, lowest)) this.fail(`pubspec.yaml asks for ${key} ${asked}, which components.registry.toolkit (${version}) does not accept`);
      return;
    }
    if (ecosystem === 'nuget') {
      const { file, version: asked } = this.nugetProject();
      if (!asked) this.fail(`${file} references ${crate}, and no Version nor Directory.Packages.props says which version`);
      if (!accepts(version, asked)) this.fail(`${file} asks for ${crate} ${asked}, which components.registry.toolkit (${version}) does not accept`);
      this.projectRoot = posix.dirname(file);
      return;
    }
    if (ecosystem === 'pip') {
      const pyproject = this.files.find((f) => f === 'pyproject.toml');
      if (!pyproject) this.fail('no pyproject.toml at the root of the template');
      const found = declaredRequirements(this.read(pyproject)).get(normalizeName(crate));
      if (!found) this.fail(`pyproject.toml does not depend on the toolkit "${crate}" that components.registry.toolkit names`);
      if (found.version !== version.replace(/\s+/g, '')) this.fail(`pyproject.toml asks for ${crate} ${found.version}, components.registry.toolkit says ${version}`);
      return;
    }
    const cargo = this.files.find((f) => f === 'Cargo.toml');
    if (!cargo) this.fail('no Cargo.toml at the root of the template');
    const found = [...declaredCrates(this.read(cargo)).values()].find((d) => (d.package ?? d.name) === crate);
    if (!found?.version && this.fromGit(this.read(cargo), crate)) {
      // Taken from git, the toolkit has no version in Cargo.toml: the one Cargo.lock locks must be accepted.
      const locked = this.files.includes('Cargo.lock') ? lockedVersions(this.read('Cargo.lock'), crate) : [];
      if (!locked.length) this.fail(`Cargo.toml takes the toolkit "${crate}" from git, and no Cargo.lock beside it says which version`);
      if (!locked.some((v) => accepts(version, v))) this.fail(`Cargo.lock locks ${crate} ${locked.join(', ')}, components.registry.toolkit says ${version}`);
      return;
    }
    if (!found) this.fail(`Cargo.toml does not depend on the toolkit "${crate}" that components.registry.toolkit names`);
    if (found.version !== version) this.fail(`Cargo.toml asks for ${crate} ${found.version}, components.registry.toolkit says ${version}`);
  }

  private base(): NativeItem {
    const base = this.def.base;
    const selected = this.selection(this.baseModules, []);
    const files: NativeFile[] = [];
    const translations: { path: string; content: string }[] = [];
    const jsonFiles: string[] = [];
    for (const path of base.files) {
      if (!this.files.includes(path) || !isText(join(this.templateDir, path))) this.fail(`base: "${path}" is not a text file of the template`);
      const content = applyMarkers(this.read(path), selected, path) ?? this.read(path);
      // A translation file is merged into the project's, not copied over it.
      if (this.isMessages(path) && textsFormat(path)) translations.push({ path, content });
      else if (this.isMessages(path) && path.endsWith('.json')) jsonFiles.push(path);
      else files.push({ path, content: this.carried(path, content), target: this.target(path) });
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
    const shown = (en: string, byName = false) => code.some((c) => c.includes(`"${escapeToml(en)}"`) || (byName && c.includes(`'${en}'`)));
    // A TypeScript or C++ catalogue is a module the base's code imports: it comes as a file, its object (its list)
    // holding the texts the base's files show and nothing else of the template's (other texts, the comments that sort
    // them).
    for (const { path, content } of translations.filter((t) => isCodeCatalogue(t.path))) {
      const lines = content.split('\n');
      const catalogue = codeCatalogue(path);
      const at = catalogue.find(lines);
      if (!at) {
        this.fail(
          textsFormat(path) === 'cpp'
            ? `base: ${path} declares no list of texts (… = std::to_array<Text>({, closed by a } that starts a line)`
            : `base: ${path} exports no object of texts (export const … = { … }, closed by a } that starts a line)`,
        );
      }
      // In a TypeScript catalogue of groups, only the texts outside any group: a group is the template's or a component's.
      const info = textsFormat(path) === 'ts' ? tsLines(lines) : null;
      const kept = lines.slice(at.open + 1, at.close).filter((l, i) => {
        if (info) {
          const line = info[at.open + 1 + i]!;
          return line.kind === 'text' && line.path.length < 1 && shown(line.key!, true);
        }
        const pair = catalogue.text(l);
        return !!pair && shown(pair[0], true);
      });
      files.push({ path, content: this.carried(path, [...lines.slice(0, at.open + 1), ...kept, ...lines.slice(at.close)].join('\n')), target: this.target(path) });
    }
    const messages: NativeMessages[] = translations.filter((t) => !isCodeCatalogue(t.path)).map(({ path, content }) => {
      const keyed = textsFormat(path) === 'toml' && isKeyedToml(this.read(path));
      return {
        language: languageOf(path),
        target: this.target(path),
        texts: Object.fromEntries([...(keyed ? keyedTexts(content) : textsOf(path, content))].filter(([en]) => shown(en, textsFormat(path) === 'resw'))),
        ...(keyed ? { keyed } : {}),
      };
    });
    // Of a JSON translation file, what is under the base's keys (none: the file is made, empty).
    const keys = base.messageKeys ?? [];
    if (keys.length) messages.push(...this.jsonMessages(keys, 'base'));
    else for (const path of jsonFiles) messages.push(this.jsonEntry(path, {}));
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
    // The lines a component adds to a gettext catalogue or a .resw file, read together once its file is done: an entry
    // spans several.
    const catalogues = new Map<string, string[]>();
    for (const file of this.files) {
      if (!isText(join(this.templateDir, file))) continue;
      const text = this.read(file);
      if (!hasComponentMarkers(text)) continue;
      const lines = text.split('\n');
      const was = keptLines(text, before, file);
      const is = keptLines(text, after, file);
      const keyed = this.isMessages(file) && textsFormat(file) === 'toml' && isKeyedToml(text);
      // A TypeScript catalogue read as the component has it, so that a text knows the groups it stands in.
      const tsInfo = new Map<number, TsLine>();
      if (this.isMessages(file) && textsFormat(file) === 'ts') {
        const kept = lines.map((_, i) => i).filter((i) => is[i]);
        tsLines(kept.map((i) => lines[i]!)).forEach((l, k) => tsInfo.set(kept[k]!, l));
      }
      let anchor: string | null = null;
      // Whether the lines added since the last line kept in both states (or a marker) hold an insertion already.
      let inBlock = false;
      let table = '';
      lines.forEach((line, i) => {
        if (keyed && is[i] && TABLE.test(line)) table = TABLE.exec(line)![1]!.trim();
        if (was[i] && !is[i]) this.fail(`${c.name}: keeping it drops line ${i + 1} of ${file}; a component's block may only add lines`);
        const added = is[i] && !was[i];
        if (added) {
          const where = `${c.name}: ${file}:${i + 1}`;
          if (this.isMessages(file)) {
            const format = textsFormat(file);
            if (!format) this.fail(`${where}: only TOML ("text" = "translation", or keyed by tables), gettext (.po), .resw, TypeScript ('key': 'text') and C++ ({"key", "text"},) translation files hold markers; list the keys of a JSON one in components.items.${c.name}.messageKeys`);
            if (format === 'po' || format === 'resw') catalogues.set(file, [...(catalogues.get(file) ?? []), line]);
            else if (format === 'ts') {
              // A text, or a line that opens or closes a group of texts (`dialog: {`, `},`).
              const l = tsInfo.get(i)!;
              if (l.kind === 'text') messages.set(file, { ...(messages.get(file) ?? {}), [l.key!]: l.text! });
              else if (l.kind === 'other' && line.trim() && !line.trim().startsWith('//')) this.fail(`${where}: "${line.trim()}" is not a 'key': 'text' line alone on its line, nor a group of them (a function cannot be carried)`);
            } else if (format === 'cpp') {
              const pair = cppText(line);
              if (pair) messages.set(file, { ...(messages.get(file) ?? {}), [pair[0]]: pair[1] });
              else if (line.trim() && !line.trim().startsWith('//')) this.fail(`${where}: "${line.trim()}" is not a {"key", "text"}, line, alone on its line`);
            } else if (keyed) {
              const m = KEYED_PAIR.exec(line);
              if (m) messages.set(file, { ...(messages.get(file) ?? {}), [table ? `${table}.${keyOf(m[1]!)}` : keyOf(m[1]!)]: unescapeToml(m[2]!) });
              else if (line.trim() && !line.trim().startsWith('#') && !TABLE.test(line)) this.fail(`${where}: "${line.trim()}" is not a key = "text" line`);
            } else {
              const pair = tomlText(line, where);
              if (pair) messages.set(file, { ...(messages.get(file) ?? {}), [pair[0]]: pair[1] });
            }
          } else if (posix.basename(file) === 'Cargo.toml') {
            // The crates come from the manifest's declaration, which check compares with these lines.
            if (line.trim() && !line.trim().startsWith('#') && !parseDependency(line)) this.fail(`${where}: a component's block of Cargo.toml holds only dependencies`);
          } else if (file.endsWith('.csproj') || posix.basename(file) === PACKAGES_PROPS) {
            // So do its NuGet packages.
            if (line.trim() && !/^\s*<!--.*-->\s*$/.test(line) && !parseNugetLine(line)) this.fail(`${where}: a component's block of ${posix.basename(file)} holds only PackageReference and PackageVersion lines`);
          } else if (file === GO_MOD) {
            // So do its Go modules.
            if (line.trim() && !line.trim().startsWith('//') && !parseRequirement(line, true)) this.fail(`${where}: a component's block of go.mod holds only requirements`);
          } else if (posix.basename(file) === 'pyproject.toml') {
            // So do its Python packages.
            if (line.trim() && !line.trim().startsWith('#') && !/^\s*"[^"]+"\s*,?\s*(?:#.*)?$/.test(line)) this.fail(`${where}: a component's block of pyproject.toml holds only dependencies`);
          } else if (line.trim()) {
            register.push({
              file: this.target(file),
              anchor: anchor === null ? null : this.carried(file, anchor),
              line: this.carried(file, line),
              ...(inBlock ? { continues: true as const } : {}),
            });
            inBlock = true;
          }
        } else inBlock = false;
        if (is[i] && line.trim()) anchor = line.trim();
      });
    }
    for (const [file, added] of catalogues) {
      const texts = textsFormat(file) === 'resw' ? reswTexts(added.join('\n'), `${c.name}: ${file}`) : poTexts(added.join('\n'), `${c.name}: ${file}`);
      if (texts.size) messages.set(file, Object.fromEntries(texts));
    }

    // Not the files of the components it needs, nor the base's, which every project of the toolkit has first.
    const own = c.files.filter((f) => !otherFiles.has(f) && !this.def.base.files.includes(f));
    const files = own.map((path) => ({ path, content: this.carried(path, applyMarkers(this.read(path), after, path) ?? this.read(path)), target: this.target(path) }));
    const module = ownersOf(this.manifest, c.file)[0] ?? 'core';
    const texts: NativeMessages[] = [...messages.entries()].map(([file, t]) => ({
      language: languageOf(file),
      target: this.target(file),
      texts: t,
      ...(textsFormat(file) === 'toml' && isKeyedToml(this.read(file)) ? { keyed: true } : {}),
      ...(textsFormat(file) === 'ts' && isNestedTs(this.read(file)) ? { nested: true } : {}),
    }));
    // The texts under its keys of the JSON translation files, but for those of the components it needs.
    const keysOf = (name: string) => this.manifest.components?.items?.[name]?.messageKeys ?? [];
    const theirs = new Set(others.flatMap(keysOf));
    texts.push(...this.jsonMessages(keysOf(c.name).filter((k) => !theirs.has(k)), c.name));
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
      docs: `${c.title} ${this.def.base.files.includes(c.file) ? 'comes with the base item: it is' : 'is'} in ${this.target(c.file)}. Its page: ${HOMEPAGE}/blob/main/registry/${this.manifest.stack}/docs/${c.name}.md`,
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
      for (const p of list ?? []) out.push(`- ${ecosystem === 'cargo' ? 'the crate' : ecosystem === 'go' ? 'the Go module' : `the ${ecosystem === 'nuget' ? 'NuGet' : ecosystem} package`} \`${p.name}\` ${p.version}${p.features?.length ? ` (${p.features.join(', ')})` : ''}`);
    }
    for (const m of item.messages ?? []) {
      const n = Object.keys(m.texts).length;
      out.push(`- ${n} ${n === 1 ? 'text' : 'texts'} in \`${m.target}\``);
    }
    for (const block of blocksOf(item.register ?? [])) {
      if (block.lines.length > 1 && STYLE_SHEET.test(block.file)) {
        // Rules read as CSS, a blank line after each one, not as one `}` after another.
        const css = block.lines.flatMap((l, i) => (l === '}' && i < block.lines.length - 1 ? [`  ${l}`, ''] : [`  ${l}`]));
        out.push(`- its rules in \`${block.file}\`:`, '  ```css', ...css, '  ```');
      } else for (const line of block.lines) out.push(`- \`${line.trim()}\` in \`${block.file}\``);
    }
    out.push('');
    const shown = examples.get(item.name) ?? [];
    if (shown.length) {
      out.push('## Example', '');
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
