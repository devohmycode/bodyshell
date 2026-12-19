// bodyshell.template.json: what a template is made of (modules), the ready-made selections (profiles)
// and how the app's identity is renamed. One per template, next to its sources.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { TemplateError } from './errors.js';
import { evaluate, namesIn } from './expr.js';
import type { TokensDef } from './tokens.js';

export const MANIFEST_FILE = 'bodyshell.template.json';

/** A path or glob owned by a module; `when` narrows it to some combinations of modules. */
export type FileRule = string | { path: string; when: string };

export interface ModuleDef {
  title: string;
  description: string;
  /** Always selected (the window, the theme, the settings). */
  required?: boolean;
  /** Modules this one needs; selected along with it. */
  requires?: string[];
  /**
   * Left out of every profile, "*" included: the project has it only when asked for, with --with (or `add` later).
   * For what the app should not do unless chosen, such as driving a program installed on the machine.
   */
  onRequest?: boolean;
  /** Files and folders that belong to this module and go when it is not selected. */
  files?: FileRule[];
  /** npm packages (dependencies or devDependencies) only this module uses. */
  npm?: string[];
  /** package.json scripts only this module uses (e.g. "tauri:dev"). */
  scripts?: string[];
  /** Top-level package.json fields only this module uses (e.g. "main", "build" for Electron). */
  packageFields?: string[];
  /**
   * Keys this module owns in JSON files, by file glob: dotted paths removed with the module, e.g.
   * { "ui/locales/*.json": ["gallery"] } for the gallery's messages.
   */
  jsonKeys?: Record<string, string[]>;
  /**
   * String items this module owns in the arrays of JSON files, by file glob: removed from every array of the file
   * that holds them, e.g. { "schemas/layout.schema.json": ["chat"] } for an enum that lists the module's pages.
   */
  jsonItems?: Record<string, string[]>;
}

export interface ProfileDef {
  title: string;
  description: string;
  /** Module names, or ["*"] for every module but those kept on request. */
  modules: string[];
}

export interface IdentityToken {
  /** Literal text in the template, e.g. "com.example.bodyshell-ui". */
  find: string;
  /** Replacement with {name} {slug} {snake} {pascal} {id} {initial}. */
  replace: string;
}

export interface Identity {
  /** Applied in order, so list longer literals first. */
  tokens: IdentityToken[];
  /** Files where tokens are replaced (default: every text file). */
  include?: string[];
  /** Files left untouched (licences, notices, lock files). */
  exclude?: string[];
  /** Files or folders to rename, `to` taking the same placeholders. */
  renames?: { from: string; to: string }[];
}

export const PLATFORMS = ['web', 'windows', 'macos', 'linux'] as const;
export const RENDERINGS = ['browser', 'webview', 'native', 'terminal'] as const;
const DESKTOP_SHELLS = ['tauri', 'electron', null] as const;
const MATURITIES = ['stable', 'experimental'] as const;

/** What weighs in choosing a stack over another: `list --json` gives it, `docs` writes the README's table from it. */
export interface Facets {
  /** Where the app runs: in a browser, or as a desktop app on these systems. */
  platforms: (typeof PLATFORMS)[number][];
  /** What its code is written in, the main language first. */
  languages: string[];
  /** browser (Electron too), webview (the system's: Tauri, Dioxus), native (no web engine) or terminal (text in cells). */
  rendering: (typeof RENDERINGS)[number][];
  /** The shell that opens a web template as a desktop app, or null for a desktop app by itself. */
  desktopShell: (typeof DESKTOP_SHELLS)[number];
  /** stable: verify, tokens and notes for coding agents (check makes sure); experimental: something is missing. */
  maturity: (typeof MATURITIES)[number];
  pros: string[];
  cons: string[];
}

export interface Manifest {
  schema: 1;
  stack: string;
  title: string;
  description: string;
  facets?: Facets;
  /** Tools the generated project needs, shown before generating. */
  requirements?: Conditional[];
  modules: Record<string, ModuleDef>;
  profiles: Record<string, ProfileDef>;
  defaultProfile: string;
  identity: Identity;
  /** Files of the template repository that never reach a generated project. */
  exclude?: string[];
  install?: { command: string };
  /** Commands to suggest once the project is created; `when` keeps one for some modules only. */
  next?: Conditional[];
  /**
   * Commands that prove a generated project is sound once its dependencies are installed (types and build,
   * translations): `create-bodyshell verify` runs them, and bodyshell.json records those of the project's modules.
   */
  verify?: Conditional[];
  /** Where the theme's colours are and what they are for: `create-bodyshell tokens` writes tokens.json and docs/tokens.md from it. */
  tokens?: TokensDef;
  /** The template's components, added one by one with `create-bodyshell add` and published as a registry. */
  components?: ComponentsDef;
}

/** A component listed by hand (native templates), or details for one found in the scanned folder. */
export interface ComponentItemDef {
  title?: string;
  description?: string;
  /** Its files, the main one first (only for a component outside the scanned folder). */
  files?: string[];
  /** Other components it needs. */
  requires?: string[];
  /** Other names that find it. */
  aliases?: string[];
  /** The packages a native component needs beyond the core, by ecosystem. */
  packages?: ComponentPackages;
  /** native: the keys (dotted paths) of the JSON translation files that hold its texts. */
  messageKeys?: string[];
}

/** A package as a project's manifest names it. */
export interface PackageDef {
  /** The name in the manifest (Cargo: the key under [dependencies]; Go: the module's path). */
  name: string;
  /** The version requirement as written, e.g. "0.2" (Go: the version go.mod requires, "v2.2.2"). */
  version: string;
  /** Features (Cargo) or extras (pip). */
  features?: string[];
  /** Cargo: the crate's own name when the key differs (`package = "…"`). */
  package?: string;
  /** Cargo: false for `default-features = false`. */
  defaultFeatures?: boolean;
}

export const ECOSYSTEMS = ['cargo', 'go', 'npm', 'nuget', 'pip', 'pub'] as const;
export type Ecosystem = (typeof ECOSYSTEMS)[number];
/** By ecosystem. pub is a toolkit's ecosystem only (an SDK): `check` and `add` read no Dart package of a component. */
export type ComponentPackages = Partial<Record<Exclude<Ecosystem, 'pub'>, PackageDef[]>>;

export interface ComponentsDef {
  /** Folder where each file matching `pattern` is a component (web templates), e.g. "src/components/ui". */
  dir?: string;
  /** File name glob inside `dir`, e.g. "*.tsx". */
  pattern?: string;
  /** Import prefixes and the folders they stand for, e.g. { "@/": "src/" }. */
  aliases?: Record<string, string>;
  /**
   * Translation files (globs). Adding a component takes them as its module has them, so that its texts
   * come in every language.
   */
  messages?: string[];
  /**
   * Files that show the components, such as the gallery (globs): their blocks marked
   * `@bodyshell-example <component…>` … `@bodyshell-example-end` are the components' examples.
   */
  examples?: string[];
  items?: Record<string, ComponentItemDef>;
  /** How the components are published for shadcn (React), shadcn-vue (Vue) or shadcn-svelte (Svelte) projects. */
  registry?: RegistryDef;
}

/** The toolkit a native registry is written for. */
export interface NativeToolkit {
  crate: string;
  version: string;
  /**
   * cargo (Cargo.toml, Cargo.lock) when not given; pip (pyproject.toml, uv.lock); nuget (the .csproj,
   * Directory.Packages.props); pub (an SDK that pubspec.yaml's environment asks for: `dart` for `sdk`, `flutter`);
   * go (a Go module that go.mod requires, by its path); npm (package.json); cmake (what CMakeLists.txt fetches with
   * FetchContent, by the version its GIT_TAG or its URL names, or finds with find_package).
   */
  ecosystem?: 'cargo' | 'pip' | 'nuget' | 'pub' | 'go' | 'npm' | 'cmake';
}

export interface RegistryDef {
  /** shadcn, shadcn-vue, shadcn-svelte for the web templates; native for Bodyshell's own format (native toolkits). */
  format: 'shadcn' | 'shadcn-vue' | 'shadcn-svelte' | 'native';
  /** Registry name, e.g. "bodyshell-react". */
  name: string;
  /** Folder under the project's components/ui where items land (default "bodyshell"). */
  folder?: string;
  /** Packages a project of this kind already has, never listed as dependencies (react, vue). */
  peer?: string[];
  /** Imports rewritten in published files, e.g. { "cn": "@/lib/utils" }. */
  imports?: Record<string, string>;
  /** Packages dropped from dependencies because an import rewrite replaces them. */
  dropDependencies?: string[];
  /** Folder (under components/ui) for files of the template that live outside `dir`. */
  sharedDir?: string;
  /** React: translation files whose `section` holds what components take in their `labels` property. */
  labels?: { en: string; fr: string; section: string };
  /**
   * Vue: vue-i18n message files read with t(), published under `prefix` (required). Svelte: the message files
   * and the `module` components import t() from, which the registry replaces with a module of its own.
   */
  messages?: { en: string; fr: string; prefix?: string; module?: string };
  /** Vue and Svelte: the stylesheet whose custom properties the components read, renamed with `prefix`. */
  tokens?: { file: string; prefix: string };
  /** shadcn: the stylesheet the values of `cssVars.light` and `cssVars.dark` come from. */
  stylesheet?: string;
  /** shadcn: theme mappings, and the names of light and dark variables read from `stylesheet`. */
  cssVars?: { theme?: Record<string, string>; light?: string[]; dark?: string[] };
  /** shadcn: names of @keyframes read from `stylesheet`. */
  keyframes?: string[];
  /**
   * native: the toolkit's crate (pip: its distribution; nuget and npm: its package; pub: its SDK; go: its module
   * path) and the versions the items accept, as its ecosystem writes a requirement ("0.3.0" for Cargo,
   * ">=6.12.1,<6.13" for pip, "[2.7.0,3.0.0)" for NuGet, "^3.11.4" for pub, "v2.2.0" for Go: that version or a later
   * one of the same major version, "^8.0.0" for npm, "7.0.3" for CMake: 7.x from 7.0.3 on, as Cargo reads it). The
   * ecosystem is Cargo when not given.
   */
  toolkit?: NativeToolkit;
  /** native: the base item every other item needs (theme, fonts, translations). */
  base?: { title?: string; description?: string; files: string[]; packages?: ComponentPackages; messageKeys?: string[]; docs?: string };
}

/** A line of text, or one kept only when its `when` holds for the selected modules. */
export type Conditional = string | { text: string; when: string };

/** The lines of a conditional list that apply to these modules. */
export function applicable(list: Conditional[] | undefined, modules: Iterable<string>): string[] {
  const kept = new Set(modules);
  return (list ?? []).flatMap((item) => (typeof item === 'string' ? [item] : evaluate(item.when, kept) ? [item.text] : []));
}

export class ManifestError extends TemplateError {}

export function loadManifest(templateDir: string): Manifest {
  const path = join(templateDir, MANIFEST_FILE);
  let manifest: Manifest;
  try {
    manifest = JSON.parse(readFileSync(path, 'utf8')) as Manifest;
  } catch (e) {
    throw new ManifestError(`Cannot read ${path}: ${(e as Error).message}`);
  }
  validate(manifest, path);
  return manifest;
}

function validate(m: Manifest, path: string): void {
  const fail = (msg: string): never => {
    throw new ManifestError(`${path}: ${msg}`);
  };
  if (m.schema !== 1) fail(`unsupported schema ${String(m.schema)} (this CLI reads schema 1; update create-bodyshell)`);
  if (!m.stack || !m.modules || !m.profiles || !m.identity) fail('stack, modules, profiles and identity are required');
  const names = new Set(Object.keys(m.modules));
  for (const [name, mod] of Object.entries(m.modules)) {
    if (!/^[a-z][a-z0-9-]*$/.test(name)) fail(`module name "${name}" must be lowercase kebab case`);
    for (const r of mod.requires ?? []) if (!names.has(r)) fail(`module "${name}" requires unknown module "${r}"`);
    for (const rule of mod.files ?? []) {
      if (typeof rule !== 'string') for (const n of namesIn(rule.when)) if (!names.has(n)) fail(`module "${name}": unknown module "${n}" in "${rule.when}"`);
    }
  }
  for (const item of [...(m.next ?? []), ...(m.requirements ?? []), ...(m.verify ?? [])]) {
    if (typeof item !== 'string') for (const n of namesIn(item.when)) if (!names.has(n)) fail(`"${item.text}": unknown module "${n}"`);
  }
  for (const [name, profile] of Object.entries(m.profiles)) {
    for (const mod of profile.modules) if (mod !== '*' && !names.has(mod)) fail(`profile "${name}" lists unknown module "${mod}"`);
  }
  if (!m.profiles[m.defaultProfile]) fail(`defaultProfile "${m.defaultProfile}" is not a profile`);
  const c = m.components;
  if (c) {
    if (c.dir && !c.pattern) fail('components.dir needs components.pattern');
    if (c.registry && !['shadcn', 'shadcn-vue', 'shadcn-svelte', 'native'].includes(c.registry.format)) fail(`unknown registry format "${String(c.registry.format)}"`);
    if (c.registry && c.registry.format !== 'native' && !c.dir) fail('components.registry needs components.dir');
    if (c.registry?.format === 'native' && (!c.registry.toolkit || !c.registry.base?.files?.length)) fail('a native registry needs components.registry.toolkit and components.registry.base.files');
  }
  if (m.facets !== undefined) validateFacets(m.facets, (msg) => fail(`facets: ${msg}`));
}

function validateFacets(f: Facets, fail: (msg: string) => never): void {
  if (typeof f !== 'object' || f === null || Array.isArray(f)) fail('must be an object');
  const keys = ['platforms', 'languages', 'rendering', 'desktopShell', 'maturity', 'pros', 'cons'];
  const unknown = Object.keys(f).filter((k) => !keys.includes(k));
  if (unknown.length) fail(`unknown ${unknown.map((k) => `"${k}"`).join(', ')} (it holds ${keys.join(', ')})`);
  const strings = (key: 'platforms' | 'languages' | 'rendering' | 'pros' | 'cons', min: number, max: number, allowed?: readonly string[]) => {
    const value: unknown = f[key];
    if (!Array.isArray(value) || value.length < min || value.length > max || value.some((v) => typeof v !== 'string' || !v.trim())) {
      fail(`${key} must list ${max === Infinity ? `at least ${min}` : `${min} to ${max}`} texts`);
    }
    for (const v of value as string[]) if (allowed && !allowed.includes(v)) fail(`${key}: "${v}" is none of ${allowed.join(', ')}`);
    if (new Set(value).size !== value.length) fail(`${key} lists the same thing twice`);
  };
  strings('platforms', 1, Infinity, PLATFORMS);
  strings('languages', 1, Infinity);
  strings('rendering', 1, Infinity, RENDERINGS);
  strings('pros', 2, 3);
  strings('cons', 2, 3);
  if (!DESKTOP_SHELLS.includes(f.desktopShell)) fail(`desktopShell must be ${DESKTOP_SHELLS.map((s) => JSON.stringify(s)).join(', ')}`);
  if (!MATURITIES.includes(f.maturity)) fail(`maturity must be ${MATURITIES.join(' or ')}`);
}

export interface Selection {
  profile: string;
  modules: string[];
}

function unknownModule(m: Manifest, name: string): ManifestError {
  const modules = Object.keys(m.modules);
  return new ManifestError(`Unknown module "${name}". Modules: ${modules.join(', ')}`, 'E_UNKNOWN_MODULE', {
    hint: `Choose among the ${m.stack} modules: ${modules.join(', ')}.`,
    details: { module: name, modules },
  });
}

/**
 * The modules a generation keeps: the profile's, plus `add`, minus `remove`, plus the required
 * modules and everything they need.
 */
export function resolveModules(m: Manifest, profile: string, add: string[] = [], remove: string[] = []): Selection {
  const def = m.profiles[profile];
  const profiles = Object.keys(m.profiles);
  if (!def) {
    throw new ManifestError(`Unknown profile "${profile}". Profiles: ${profiles.join(', ')}`, 'E_UNKNOWN_PROFILE', {
      hint: `Choose one of the ${m.stack} profiles: ${profiles.join(', ')}.`,
      details: { profile, profiles },
    });
  }
  const all = Object.keys(m.modules);
  for (const n of [...add, ...remove]) {
    if (!m.modules[n]) throw unknownModule(m, n);
  }
  // ("*" is every module but those kept on request)
  const chosen = new Set(def.modules.includes('*') ? all.filter((n) => !m.modules[n]!.onRequest) : def.modules);
  for (const n of add) chosen.add(n);
  for (const n of remove) {
    if (m.modules[n]!.required) {
      throw new ManifestError(`Module "${n}" is part of every ${m.stack} app and cannot be removed`, 'E_INVALID_SELECTION', {
        hint: `Leave "${n}" out of --without.`,
        details: { module: n },
      });
    }
    chosen.delete(n);
  }
  for (const [n, mod] of Object.entries(m.modules)) if (mod.required) chosen.add(n);

  // Close over `requires`, refusing to bring back a module the user removed on purpose.
  const queue = [...chosen];
  while (queue.length) {
    const n = queue.pop()!;
    for (const r of m.modules[n]!.requires ?? []) {
      if (remove.includes(r)) {
        throw new ManifestError(`Module "${n}" needs "${r}", which --without removes`, 'E_INVALID_SELECTION', {
          hint: `Keep "${r}", or leave "${n}" out too.`,
          details: { module: n, needs: r },
        });
      }
      if (!chosen.has(r)) {
        chosen.add(r);
        queue.push(r);
      }
    }
  }
  // Keep the manifest's order, which reads from the core outwards.
  return { profile, modules: all.filter((n) => chosen.has(n)) };
}

/** The given modules, the required ones and everything they need, in manifest order. */
export function closeModules(m: Manifest, modules: string[]): string[] {
  const chosen = new Set(modules);
  for (const [n, mod] of Object.entries(m.modules)) if (mod.required) chosen.add(n);
  const queue = [...chosen];
  while (queue.length) {
    const n = queue.pop()!;
    const def = m.modules[n];
    if (!def) throw unknownModule(m, n);
    for (const r of def.requires ?? []) {
      if (!chosen.has(r)) {
        chosen.add(r);
        queue.push(r);
      }
    }
  }
  return Object.keys(m.modules).filter((n) => chosen.has(n));
}
