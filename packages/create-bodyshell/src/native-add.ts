// Installs native registry items (schema/registry-item.native.schema.json) into a project of their toolkit that
// create-bodyshell did not make: a Rust project (Cargo.toml, Cargo.lock), a Python one (pyproject.toml, uv.lock), a .NET
// one (its .csproj), a Dart package (pubspec.yaml), a Go module (go.mod), a Node project (package.json) or a C++ one built
// with CMake (CMakeLists.txt). An item comes by name (from a registry folder or address), by file or by URL; the
// items it needs come first, the base item included. Each step leaves what is there alone, so that installing twice
// changes nothing:
//
//   1. the toolkit's version locked in Cargo.lock (uv.lock), or asked for by the .csproj (Directory.Packages.props),
//      by pubspec.yaml's environment, by go.mod or by package.json, or fetched by CMakeLists.txt, must be one the
//      items accept;
//   2. the items they need are installed first, the base item included;
//   3. files are copied (one already there with other content stops everything, before anything is written; one
//      that holds the item's lines with registration lines among them is the item's);
//   4. crates are added to Cargo.toml's [dependencies], Python packages to pyproject.toml's, NuGet packages to the
//      .csproj (their versions to Directory.Packages.props when it manages them), Go modules to go.mod's requirements,
//      npm packages to package.json's dependencies;
//   5. texts are merged into the translation files, without duplicates (a translation file the project lacks is made,
//      even with no text, since the code may read it): TOML ones by English text, or into their table when keyed by
//      a dotted key, JSON, TypeScript and C++ ones by key (a TypeScript or C++ catalogue is a file of the base item);
//   6. the registration lines are inserted after their anchors, each block of them (`continues`) once and whole,
//      though some of its lines are elsewhere in the file.
//
// A path with a name placeholder (`src/{snake}/theme.py`) lands in the project's own package, named by its
// pyproject.toml; in a Dart file, `{snake}` is the package's name in pubspec.yaml (`package:{snake}/…`); in a Go
// file, `{slug}` is the module's path in go.mod (`{slug}/internal/theme`). Everything is worked out in memory first, so a failure writes nothing, and --dry-run writes nothing
// either.

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, normalize, relative, resolve } from 'node:path';
import { addCrates, lockedVersions, packageName } from './cargo.js';
import { CMAKE_LISTS, cmakeVersions } from './cmake.js';
import { BodyshellError } from './errors.js';
import { addModules, GO_MOD, modulePath, requirements } from './gomod.js';
import type { NativeToolkit } from './manifest.js';
import { deriveNames, type AppNames } from './names.js';
import { BASE_ITEM, PASCAL, SNAKE, escapePo, escapeToml, escapeXml, isCodeCatalogue, mergeCodeTexts, mergeKeyedTexts, SLUG, textsFormat, textsOf, toolkitAccepts, type Insertion, type NativeItem } from './native.js';
import { addNpmPackages, addPackageCommand, nodeInstaller, npmLowest, npmRange } from './npm.js';
import { addNugetPackages, PACKAGES_PROPS, requestedVersion } from './nuget.js';
import { environmentConstraint, environmentKey, lowestVersion, pubspecName } from './pubspec.js';
import { addRequirements, normalizeName } from './pyproject.js';
import { localStacks } from './source.js';

export interface NativeAddResult {
  /** Items asked for that changed the project. */
  components: string[];
  /** Items they needed that changed it (the base item among them). */
  brought: string[];
  /** Items asked for that the project already had whole. */
  present: string[];
  /** Files written or changed, relative to the project. */
  files: string[];
  /** Crates added to Cargo.toml. */
  crates: string[];
  /** Python packages added to pyproject.toml. */
  pip: string[];
  /** NuGet packages added to the project file. */
  nuget: string[];
  /** Go modules added to the requirements of go.mod. */
  go: string[];
  /** npm packages added to package.json's dependencies. */
  npm: string[];
  /** Texts added to translation files. */
  texts: number;
  /** The toolkit and the version the project locks. */
  toolkit: { crate: string; version: string };
  /** --dry-run: files that are there with other content, which would stop the install. */
  conflicts: string[];
}

interface Located {
  item: NativeItem;
  /** Where the items it names live: a folder, or an address ending with "/". */
  base: string;
  /** Where it came from, for messages. */
  from: string;
}

const isUrl = (s: string) => /^https?:\/\//i.test(s);

/** Whether an argument of "add" names an item by file or address rather than by name. */
export function isItemReference(arg: string): boolean {
  return isUrl(arg) || /\.json$/i.test(arg);
}

function parseItem(text: string, from: string): NativeItem {
  let item: NativeItem;
  try {
    item = JSON.parse(text) as NativeItem;
  } catch (e) {
    throw new BodyshellError('E_INVALID_ITEM', `${from} is not JSON: ${(e as Error).message}`);
  }
  const ok =
    item &&
    typeof item === 'object' &&
    typeof item.name === 'string' &&
    Array.isArray(item.files) &&
    item.files.every((f) => typeof f?.target === 'string' && typeof f.content === 'string') &&
    typeof item.toolkit?.crate === 'string' &&
    typeof item.toolkit.version === 'string';
  if (!ok) {
    throw new BodyshellError('E_INVALID_ITEM', `${from} is not a native registry item (it needs name, toolkit and files)`, {
      details: { from },
    });
  }
  return item;
}

async function fetchText(url: string): Promise<string | null> {
  let res: Response;
  try {
    res = await fetch(url);
  } catch (e) {
    throw new BodyshellError('E_NETWORK', `${url} could not be reached: ${(e as Error).message}`, {
      hint: 'Check the connection, or install from a clone of the repository: --registry <its registry/<stack> folder>.',
    });
  }
  if (res.status === 404) return null;
  if (!res.ok) throw new BodyshellError('E_NETWORK', `${url} answered ${res.status}`);
  return res.text();
}

/** An item by address, by file, or by name in the registry at `registry` (a folder or an address). */
async function loadItem(ref: string, registry: string | undefined, cwd: string): Promise<Located> {
  let from: string;
  if (isUrl(ref)) from = ref;
  else if (isItemReference(ref) || existsSync(resolve(cwd, ref))) from = resolve(cwd, ref);
  else {
    if (!registry) {
      throw new BodyshellError('E_USAGE', `"${ref}" is a name, and no registry says where to find it`, {
        hint: 'Give the registry (--registry <folder or address>, or --stack <stack> for the one on GitHub), or the item\'s file or address.',
      });
    }
    from = isUrl(registry) ? `${registry.replace(/\/?$/, '/')}${ref}.json` : join(resolve(cwd, registry), `${ref}.json`);
  }
  let text: string | null;
  if (isUrl(from)) text = await fetchText(from);
  else text = existsSync(from) ? readFileSync(from, 'utf8') : null;
  if (text === null) {
    throw new BodyshellError('E_UNKNOWN_ITEM', `No registry item at ${from}`, {
      hint: 'Check the name against the registry\'s registry.json, or the file or address.',
      details: { item: ref, from },
    });
  }
  const base = isUrl(from) ? from.replace(/[^/]*$/, '') : dirname(from);
  return { item: parseItem(text, from), base, from };
}

/** The items and those they need, those needed first, each once. */
async function resolveItems(refs: string[], registry: string | undefined, cwd: string): Promise<{ order: Located[]; asked: Set<string> }> {
  const order: Located[] = [];
  const seen = new Set<string>();
  const asked = new Set<string>();
  const visit = async (loc: Located, path: string[]) => {
    if (seen.has(loc.item.name)) return;
    if (path.includes(loc.item.name)) throw new BodyshellError('E_INVALID_ITEM', `${loc.from}: the items need each other (${[...path, loc.item.name].join(' → ')})`);
    for (const dep of loc.item.registryDependencies ?? []) {
      await visit(await loadItem(dep, loc.base, cwd), [...path, loc.item.name]);
    }
    seen.add(loc.item.name);
    order.push(loc);
  };
  for (const ref of refs) {
    const loc = await loadItem(ref, registry, cwd);
    asked.add(loc.item.name);
    await visit(loc, []);
  }
  return { order, asked };
}

/** The lock file of a toolkit's ecosystem, and the versions of a package it holds. */
export function lockOf(toolkit: Pick<NativeToolkit, 'ecosystem'>): { file: string; versions: (lock: string, name: string) => string[] } {
  if (toolkit.ecosystem === 'pip') {
    // uv.lock writes the same [[package]] blocks as Cargo.lock, with normalized names.
    return { file: 'uv.lock', versions: (lock, name) => lockedVersions(lock, normalizeName(name)) };
  }
  return { file: 'Cargo.lock', versions: lockedVersions };
}

/** The project file of a .NET project: the one .csproj in its folder; null when there is none, or several. */
export function csprojIn(projectDir: string): string | null {
  const found = existsSync(projectDir) ? readdirSync(projectDir).filter((f) => f.endsWith('.csproj')) : [];
  return found.length === 1 ? found[0]! : null;
}

/** The Directory.Packages.props that governs a folder, as MSBuild finds it: there or in the nearest folder above. */
export function packagesPropsFor(projectDir: string): string | null {
  for (let dir = resolve(projectDir); ; dir = dirname(dir)) {
    if (existsSync(join(dir, PACKAGES_PROPS))) return join(dir, PACKAGES_PROPS);
    if (dirname(dir) === dir) return null;
  }
}

/**
 * The versions of the toolkit a project locks (Cargo.lock, uv.lock) or asks for (pub: pubspec.yaml; NuGet: its
 * .csproj, or the Directory.Packages.props above it; Go: go.mod; npm: package.json; CMake: what CMakeLists.txt
 * fetches), and the file that says so; null when that file is not there.
 */
export function toolkitVersions(projectDir: string, toolkit: Pick<NativeToolkit, 'crate' | 'ecosystem'>): { file: string; versions: string[] } | null {
  if (toolkit.ecosystem === 'cmake') {
    // The version CMakeLists.txt fetches the toolkit at (its FetchContent_Declare's GIT_TAG or URL), or asks
    // find_package for.
    const path = join(projectDir, CMAKE_LISTS);
    if (!existsSync(path)) return null;
    return { file: CMAKE_LISTS, versions: cmakeVersions(readFileSync(path, 'utf8'), toolkit.crate) };
  }
  if (toolkit.ecosystem === 'go') {
    // The version go.mod requires of the module: the one a build takes, unless another module asks for a later one.
    const path = join(projectDir, GO_MOD);
    if (!existsSync(path)) return null;
    const found = requirements(readFileSync(path, 'utf8')).get(toolkit.crate);
    return { file: GO_MOD, versions: found ? [found.version] : [] };
  }
  if (toolkit.ecosystem === 'pub') {
    // The SDK pubspec.yaml's environment asks for, by the lowest version its constraint takes.
    const path = join(projectDir, 'pubspec.yaml');
    if (!existsSync(path)) return null;
    const asked = environmentConstraint(readFileSync(path, 'utf8'), environmentKey(toolkit.crate));
    const lowest = asked && lowestVersion(asked);
    return { file: 'pubspec.yaml', versions: lowest ? [lowest] : [] };
  }
  if (toolkit.ecosystem === 'npm') {
    // The package package.json asks for, by the lowest version its range takes.
    const path = join(projectDir, 'package.json');
    if (!existsSync(path)) return null;
    const asked = npmRange(readFileSync(path, 'utf8'), toolkit.crate);
    const lowest = asked === undefined ? null : npmLowest(asked);
    return { file: 'package.json', versions: lowest ? [lowest] : [] };
  }
  if (toolkit.ecosystem === 'nuget') {
    const csproj = csprojIn(projectDir);
    if (!csproj) return null;
    const props = packagesPropsFor(projectDir);
    const asked = requestedVersion(readFileSync(join(projectDir, csproj), 'utf8'), props ? readFileSync(props, 'utf8') : null, toolkit.crate);
    // A range ("[2.7.0,)") is read by its lower bound, the version a restore takes.
    return { file: csproj, versions: asked ? [asked.replace(/^\s*[[(]\s*/, '')] : [] };
  }
  const { file, versions } = lockOf(toolkit);
  const lockPath = join(projectDir, file);
  return existsSync(lockPath) ? { file, versions: versions(readFileSync(lockPath, 'utf8'), toolkit.crate) } : null;
}

/** The version of the toolkit the project locks (asks for, with NuGet), if the items accept it. */
function checkToolkit(projectDir: string, items: NativeItem[]): { crate: string; version: string } {
  let found: { crate: string; version: string } | null = null;
  for (const { toolkit } of items) {
    const pip = toolkit.ecosystem === 'pip';
    const nuget = toolkit.ecosystem === 'nuget';
    const pub = toolkit.ecosystem === 'pub';
    const go = toolkit.ecosystem === 'go';
    const npm = toolkit.ecosystem === 'npm';
    const cmake = toolkit.ecosystem === 'cmake';
    // npm or Bun: the project's own, for the commands the hints give.
    const npmAdd = npm ? addPackageCommand(nodeInstaller(projectDir), toolkit.crate, toolkit.version) : '';
    const asks = nuget || pub || go || npm || cmake;
    const there = toolkitVersions(projectDir, toolkit);
    if (there === null) {
      const file = nuget ? 'one .csproj' : pub ? 'pubspec.yaml' : go ? GO_MOD : npm ? 'package.json' : cmake ? CMAKE_LISTS : lockOf(toolkit).file;
      throw new BodyshellError('E_TOOLKIT_MISSING', `No ${file} here: the items are written for ${toolkit.crate} ${toolkit.version}, and the version the project ${asks ? 'asks for' : 'locks'} decides`, {
        hint: nuget
          ? 'Run "add" in the folder of the project file (.csproj).'
          : pub
            ? 'Run "add" at the root of the Dart package, where its pubspec.yaml is.'
            : go
            ? 'Run "add" at the root of the Go module, where its go.mod is.'
            : npm
            ? 'Run "add" at the root of the Node package, where its package.json is.'
            : cmake
            ? 'Run "add" at the root of the CMake project, where its CMakeLists.txt is.'
            : pip
            ? 'Run "uv lock" at the root of the project, then add again.'
            : 'Run "cargo generate-lockfile" (or build once) at the root of the project, then add again.',
        details: { crate: toolkit.crate, accepts: toolkit.version },
      });
    }
    const locked = there.versions;
    if (!locked.length) {
      const command = cmake
        ? `FetchContent_Declare(${toolkit.crate} GIT_REPOSITORY … GIT_TAG v${toolkit.version}) and FetchContent_MakeAvailable(${toolkit.crate}) in CMakeLists.txt`
        : nuget ? `dotnet add package ${toolkit.crate}` : go ? `go get ${toolkit.crate}@${toolkit.version}` : npm ? npmAdd : pip ? `uv add "${toolkit.crate}${toolkit.version}"` : `cargo add ${toolkit.crate}@${toolkit.version}`;
      const key = environmentKey(toolkit.crate);
      throw new BodyshellError('E_TOOLKIT_MISSING', `The project does not use ${toolkit.crate}, which the items are written for`, {
        hint: pub
          ? `Give pubspec.yaml's environment the version of ${toolkit.crate} the project is written for ("${key}: ${toolkit.version}"), or choose the items of the project's own toolkit.`
          : `Add it first ("${command}"), or choose the items of the project's own toolkit.`,
        details: { crate: toolkit.crate, accepts: toolkit.version },
      });
    }
    const good = locked.find((v) => toolkitAccepts(toolkit, v));
    if (!good) {
      throw new BodyshellError('E_TOOLKIT_VERSION', `The project ${asks ? 'asks for' : 'locks'} ${toolkit.crate} ${locked.join(', ')}; the items are written for ${toolkit.version}`, {
        hint: nuget
          ? `Move the project to a version of ${toolkit.crate} in ${toolkit.version} (its PackageReference or PackageVersion), or take the items of a release written for its version.`
          : pub
            ? `Move the project to ${toolkit.crate} ${toolkit.version} (pubspec.yaml's environment, "${environmentKey(toolkit.crate)}"), or take the items of a release written for its version.`
            : go
            ? `Move the project to ${toolkit.crate} ${toolkit.version} or a later version of the same major version ("go get ${toolkit.crate}@${toolkit.version}"), or take the items of a release written for its version.`
            : npm
            ? `Move the project to ${toolkit.crate} ${toolkit.version} (${npmAdd}), or take the items of a release written for its version.`
            : cmake
            ? `Move the project to ${toolkit.crate} ${toolkit.version} or a later version of the same major version (the GIT_TAG or the URL of its FetchContent_Declare in CMakeLists.txt), or take the items of a release written for its version.`
            : pip
            ? `Move the project to ${toolkit.crate}${toolkit.version} ("uv add "${toolkit.crate}${toolkit.version}""), or take the items of a release written for its version.`
            : `Move the project to ${toolkit.crate} ${toolkit.version} ("cargo update -p ${toolkit.crate}" after changing Cargo.toml), or take the items of a release written for its version.`,
        details: { crate: toolkit.crate, locked, accepts: toolkit.version },
      });
    }
    found ??= { crate: toolkit.crate, version: good };
  }
  return found!;
}

/** The project's files as the install leaves them, read from disk once and changed in memory. */
class Files {
  private readonly now = new Map<string, string | null>();
  readonly changed = new Set<string>();
  constructor(private readonly root: string) {}

  get(path: string): string | null {
    if (!this.now.has(path)) {
      const full = join(this.root, path);
      this.now.set(path, existsSync(full) ? readFileSync(full, 'utf8') : null);
    }
    return this.now.get(path)!;
  }

  set(path: string, text: string): void {
    if (this.get(path) === text) return;
    this.now.set(path, text);
    this.changed.add(path);
  }

  write(): void {
    for (const path of this.changed) {
      const full = join(this.root, path);
      mkdirSync(dirname(full), { recursive: true });
      writeFileSync(full, this.now.get(path)!);
    }
  }
}

/**
 * The project's names, for the placeholders of item paths: its package as pyproject.toml names it
 * (`[tool.uv.build-backend] module-name`, else `[project] name`), or as pubspec.yaml does (`name`). Null when nothing
 * names it.
 */
function projectNames(projectDir: string): AppNames | null {
  const pubspec = join(projectDir, 'pubspec.yaml');
  const dart = existsSync(pubspec) ? pubspecName(readFileSync(pubspec, 'utf8')) : null;
  if (dart) return { ...deriveNames(dart), snake: dart };
  const path = join(projectDir, 'pyproject.toml');
  if (!existsSync(path)) return null;
  const text = readFileSync(path, 'utf8');
  const value = (section: string, key: string) => {
    const at = text.search(new RegExp(`^[ \\t]*\\[${section.replace(/\./g, '\\.')}\\][ \\t]*$`, 'm'));
    if (at < 0) return undefined;
    const body = text.slice(at).split(/\r?\n/).slice(1);
    const end = body.findIndex((l) => /^\s*\[/.test(l));
    return (end < 0 ? body : body.slice(0, end)).map((l) => new RegExp(`^\\s*${key}\\s*=\\s*"([^"]+)"`).exec(l)?.[1]).find(Boolean);
  };
  const name = value('project', 'name');
  if (!name) return null;
  const names = deriveNames(name);
  const module = value('tool.uv.build-backend', 'module-name');
  return module ? { ...names, snake: module } : names;
}

/** A path an item may write: relative, inside the project. */
function safeTarget(target: string, from: string): string {
  const path = normalize(target).replace(/\\/g, '/');
  if (isAbsolute(target) || path.startsWith('../') || path === '..') {
    throw new BodyshellError('E_INVALID_ITEM', `${from}: "${target}" is outside the project`);
  }
  return path;
}

const eolOf = (text: string) => (text.includes('\r\n') ? '\r\n' : '\n');
/**
 * Whether a file there is the item's: its lines, in their order, with others among them. Registration inserts lines
 * into files the project already has, and one of them may come from an item (the base's module file, which its
 * components declare themselves in).
 */
function holds(there: string, content: string): boolean {
  const want = content.replace(/\r\n/g, '\n').split('\n');
  let i = 0;
  for (const line of there.replace(/\r\n/g, '\n').split('\n')) if (i < want.length && line === want[i]) i++;
  return i === want.length;
}

/** The start and the end of a new .resw file, as Visual Studio writes one. */
const RESW_HEAD = [
  '<?xml version="1.0" encoding="utf-8"?>',
  '<root>',
  ...[
    ['resmimetype', 'text/microsoft-resx'],
    ['version', '2.0'],
    ['reader', 'System.Resources.ResXResourceReader, System.Windows.Forms, Version=4.0.0.0, Culture=neutral, PublicKeyToken=b77a5c561934e089'],
    ['writer', 'System.Resources.ResXResourceWriter, System.Windows.Forms, Version=4.0.0.0, Culture=neutral, PublicKeyToken=b77a5c561934e089'],
  ].flatMap(([name, value]) => [`  <resheader name="${name}">`, `    <value>${value}</value>`, '  </resheader>']),
  '</root>',
];

/** A .resw file with texts added before its `</root>`, in the indentation of its own; made when it is new. */
function addReswTexts(text: string, texts: [string, string][]): string {
  const eol = text ? eolOf(text) : '\n';
  const lines = text.trim() ? text.replace(/\r?\n$/, '').split(/\r?\n/) : [...RESW_HEAD];
  const indent = /^([ \t]*)<(?:data|resheader)\b/m.exec(lines.join('\n'))?.[1] ?? '  ';
  const inner = indent.length ? indent + indent.slice(0, indent.length) : '    ';
  const close = lines.findLastIndex((l) => /^\s*<\/root>/.test(l));
  const entries = texts.flatMap(([name, value]) => [`${indent}<data name="${escapeXml(name).replace(/"/g, '&quot;')}" xml:space="preserve">`, `${inner}<value>${escapeXml(value)}</value>`, `${indent}</data>`]);
  lines.splice(close < 0 ? lines.length : close, 0, ...entries);
  return lines.join(eol) + eol;
}

/** A translation file with texts added in its own format; a gettext catalogue or a .resw file gets its header when it is new. */
function addTexts(text: string, target: string, language: string, texts: [string, string][]): string {
  if (textsFormat(target) === 'resw') return addReswTexts(text, texts);
  if (textsFormat(target) !== 'po') return append(text, texts.map(([en, tr]) => `"${escapeToml(en)}" = "${escapeToml(tr)}"`));
  const head = text.trim() ? [] : ['msgid ""', 'msgstr ""', '"Content-Type: text/plain; charset=UTF-8\\n"', `"Language: ${escapePo(language)}\\n"`];
  const lines = texts.flatMap(([en, tr]) => ['', `msgid "${escapePo(en)}"`, `msgstr "${escapePo(tr)}"`]);
  // One blank line between entries, whatever the file ended with.
  if (!head.length && /\n\s*\n$/.test(text)) lines.shift();
  return append(text.trim() ? text : '', [...head, ...lines]);
}

/** Lines appended at the end of a text, which ends with a line break. */
function append(text: string, lines: string[]): string {
  const eol = text ? eolOf(text) : '\n';
  const head = text && !text.endsWith('\n') ? text + eol : text;
  return head + lines.map((l) => l + eol).join('');
}

/**
 * Texts merged into a JSON translation file by their dotted paths (`flat`: each under its whole key, at the top), those
 * it has left alone; null when it has them all.
 * The file keeps its indentation and line endings.
 */
export function mergeJson(text: string, texts: Record<string, string>, target: string, flat = false): { text: string; added: number } | null {
  let data: Record<string, unknown>;
  try {
    data = text.trim() ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch (e) {
    throw new BodyshellError('E_EXISTS', `${target} is not JSON: ${(e as Error).message}`, { details: { files: [target] } });
  }
  let added = 0;
  for (const [key, value] of Object.entries(texts)) {
    if (flat) {
      if (data[key] === undefined) {
        data[key] = value;
        added++;
      }
      continue;
    }
    const parts = key.split('.');
    let node: Record<string, unknown> = data;
    for (const part of parts.slice(0, -1)) {
      if (node[part] === undefined) node[part] = {};
      const next = node[part];
      if (!next || typeof next !== 'object' || Array.isArray(next)) {
        throw new BodyshellError('E_EXISTS', `${target} holds a text at "${part}", where the item puts the group of "${key}"`, { details: { files: [target] } });
      }
      node = next as Record<string, unknown>;
    }
    const leaf = parts.at(-1)!;
    if (node[leaf] === undefined) {
      node[leaf] = value;
      added++;
    }
  }
  if (!added) return null;
  const indent = /^([ \t]+)"/m.exec(text)?.[1] ?? '  ';
  const eol = text ? eolOf(text) : '\n';
  return { text: JSON.stringify(data, null, indent).replace(/\n/g, eol) + eol, added };
}

/** A block of registration lines: each after the one before it, the first after `anchor`. */
interface Run {
  file: string;
  anchor: string | null;
  lines: string[];
  /** Its anchor is the last line of the block before it, in the same file: it goes right after that block. */
  follows: boolean;
}

/**
 * An item's registration lines as blocks: a line marked `continues` whose anchor is the line before it, in the same
 * file, belongs to that line's block; any other line starts a block. A block is what one of the component's marked
 * blocks adds, inserted or left alone as a whole: its lines one by one may each be elsewhere in the file already (a
 * `}`, an attribute), though the block is not.
 */
function runsOf(register: Insertion[]): Run[] {
  const runs: Run[] = [];
  for (const r of register) {
    const last = runs.at(-1);
    const chained = !!last && last.file === r.file && r.anchor === last.lines.at(-1)!.trim();
    if (chained && r.continues) last.lines.push(r.line);
    else runs.push({ file: r.file, anchor: r.anchor, lines: [r.line], follows: chained });
  }
  return runs;
}

/**
 * Inserts a block of lines after the line at `after` (the end of the block before it), else after its anchor (null:
 * at the start; not found: at the end), unless the text has the whole block already, one line after the other (blank
 * lines aside); lines are compared without leading and trailing spaces. Returns the text, null when it is unchanged,
 * and the index of the block's last line, which the next block may follow.
 */
function insertRun(text: string, anchor: string | null, run: string[], after?: number): { text: string | null; end: number } {
  const eol = text ? eolOf(text) : '\n';
  const lines = text ? text.replace(/\r?\n$/, '').split(/\r?\n/) : [];
  let at = after ?? (anchor === null ? -1 : lines.findIndex((l) => l.trim() === anchor));
  if (after === undefined && anchor !== null && at < 0) at = lines.length - 1;
  const want = run.map((l) => l.trim());
  const filled = lines.flatMap((l, i) => (l.trim() ? [i] : []));
  const starts: number[] = [];
  for (let s = 0; s + want.length <= filled.length; s++) {
    if (want.every((w, k) => lines[filled[s + k]!]!.trim() === w)) starts.push(s);
  }
  if (starts.length) {
    // Already there: where it goes, if it is there, else wherever it is.
    const s = starts.find((x) => filled[x]! > at) ?? starts[0]!;
    return { text: null, end: filled[s + want.length - 1]! };
  }
  lines.splice(at + 1, 0, ...run);
  return { text: lines.join(eol) + eol, end: at + run.length };
}

export async function addNativeItems(o: {
  projectDir: string;
  refs: string[];
  /** Where items named by name are: a folder or an address. */
  registry?: string;
  log: (msg: string) => void;
  dryRun?: boolean;
}): Promise<NativeAddResult> {
  const { order, asked } = await resolveItems(o.refs, o.registry, process.cwd());
  const toolkit = checkToolkit(o.projectDir, order.map((l) => l.item));
  const files = new Files(o.projectDir);
  let appNames: AppNames | null | undefined;
  const namesOf = () => {
    appNames ??= projectNames(o.projectDir);
    if (!appNames) {
      throw new BodyshellError('E_USAGE', 'The items go into the project\'s package, and no pyproject.toml ([project] name) or pubspec.yaml (name) here names it', {
        hint: 'Run "add" at the root of the Python project or the Dart package, where its pyproject.toml or pubspec.yaml is.',
      });
    }
    return appNames;
  };
  const conflicts: string[] = [];
  const crates: string[] = [];
  const pipAdded: string[] = [];
  const nugetAdded: string[] = [];
  const goAdded: string[] = [];
  const npmAdded: string[] = [];
  let texts = 0;
  const touched = new Set<string>();
  // `{slug}` in a target: the package's name, as Cargo.toml declares it (a gettext catalogue is named after it).
  // `{snake}`: the Python package, as pyproject.toml names it (its files land in it).
  const place = (target: string, from: string) => {
    if (target.includes(SLUG)) {
      const name = packageName(files.get('Cargo.toml') ?? '') ?? (files.get('pyproject.toml') === null ? null : projectNames(o.projectDir)?.slug);
      if (!name) throw new BodyshellError('E_TOOLKIT_MISSING', `${from}: "${target}" is named after the package, and no Cargo.toml here declares one`);
      target = target.split(SLUG).join(name);
    }
    if (target.includes('{snake}')) target = target.split('{snake}').join(namesOf().snake);
    return safeTarget(target, from);
  };

  // `{pascal}` in a NuGet item's files: the project's root namespace, as its .csproj names it (RootNamespace, else the
  // file's name). `{snake}` in a pub item's files: the package's name, as pubspec.yaml gives it. `{slug}` in a Go
  // item's files: the module's path, as go.mod gives it.
  let namespace: string | undefined;
  let goModule: string | null | undefined;
  const fill = (text: string, item: NativeItem) => {
    if (item.toolkit.ecosystem === 'go') {
      if (!text.includes(SLUG)) return text;
      if (goModule === undefined) goModule = modulePath(files.get(GO_MOD) ?? '');
      if (!goModule) throw new BodyshellError('E_TOOLKIT_MISSING', 'No go.mod here names a module: run "add" at the root of the Go module');
      return text.split(SLUG).join(goModule);
    }
    if (item.toolkit.ecosystem === 'pub') return text.includes(SNAKE) ? text.split(SNAKE).join(namesOf().snake) : text;
    if (item.toolkit.ecosystem !== 'nuget' || !text.includes(PASCAL)) return text;
    if (namespace === undefined) {
      const csproj = csprojIn(o.projectDir);
      if (!csproj) throw new BodyshellError('E_TOOLKIT_MISSING', 'No .csproj here, or several: run "add" in the folder of the project file');
      namespace = /<RootNamespace>\s*([^<\s]+)\s*<\/RootNamespace>/.exec(files.get(csproj) ?? '')?.[1] ?? csproj.replace(/\.csproj$/, '');
    }
    return text.split(PASCAL).join(namespace);
  };

  for (const { item, from } of order) {
    const before = files.changed.size;
    const changes = { files: 0, crates: 0, texts: 0, lines: 0 };
    for (const f of item.files) {
      const target = place(f.target, from);
      const content = fill(f.content, item);
      const there = files.get(target);
      if (there === null) {
        files.set(target, content);
        changes.files++;
      } else if (!holds(there, content)) conflicts.push(target);
    }
    const cargo = item.packages?.cargo ?? [];
    if (cargo.length) {
      const manifest = files.get('Cargo.toml');
      if (manifest === null) throw new BodyshellError('E_TOOLKIT_MISSING', 'No Cargo.toml here: run "add" at the root of the Rust project');
      const done = addCrates(manifest, cargo);
      if (done.added.length) {
        files.set('Cargo.toml', done.text);
        crates.push(...done.added.filter((c) => !crates.includes(c)));
        changes.crates += done.added.length;
      }
    }
    const pip = item.packages?.pip ?? [];
    if (pip.length) {
      const done = addRequirements(files.get('pyproject.toml') ?? '', pip);
      if (!done) throw new BodyshellError('E_TOOLKIT_MISSING', 'No [project] in a pyproject.toml here: run "add" at the root of the Python project');
      if (done.added.length) {
        files.set('pyproject.toml', done.text);
        pipAdded.push(...done.added.filter((p) => !pipAdded.includes(p)));
        changes.crates += done.added.length;
      }
    }
    const nuget = item.packages?.nuget ?? [];
    if (nuget.length) {
      const csproj = csprojIn(o.projectDir);
      if (!csproj) throw new BodyshellError('E_TOOLKIT_MISSING', 'No .csproj here, or several: run "add" in the folder of the project file');
      const propsPath = packagesPropsFor(o.projectDir);
      const props = propsPath ? relative(o.projectDir, propsPath).replace(/\\/g, '/') : null;
      const done = addNugetPackages(files.get(csproj) ?? '', props ? files.get(props) : null, nuget);
      if (!done) throw new BodyshellError('E_INVALID_ITEM', `${csproj} or ${PACKAGES_PROPS} has no </Project> to add the packages to`);
      if (done.added.length) {
        files.set(csproj, done.csproj);
        if (props && done.props !== null) files.set(props, done.props);
        nugetAdded.push(...done.added.filter((p) => !nugetAdded.includes(p)));
        changes.crates += done.added.length;
      }
    }
    const go = item.packages?.go ?? [];
    if (go.length) {
      const done = addModules(files.get(GO_MOD) ?? '', go);
      if (!done) throw new BodyshellError('E_TOOLKIT_MISSING', 'No go.mod here names a module: run "add" at the root of the Go module');
      if (done.added.length) {
        files.set(GO_MOD, done.text);
        goAdded.push(...done.added.filter((p) => !goAdded.includes(p)));
        changes.crates += done.added.length;
      }
    }
    const npm = item.packages?.npm ?? [];
    if (npm.length) {
      const manifest = files.get('package.json');
      const done = manifest === null ? null : addNpmPackages(manifest, npm);
      if (!done) throw new BodyshellError('E_TOOLKIT_MISSING', 'No package.json here that can be read: run "add" at the root of the Node package');
      if (done.added.length) {
        files.set('package.json', done.text);
        npmAdded.push(...done.added.filter((p) => !npmAdded.includes(p)));
        changes.crates += done.added.length;
      }
    }
    for (const m of item.messages ?? []) {
      const target = place(m.target, from);
      if (isCodeCatalogue(target)) {
        // A TypeScript or C++ catalogue is a module the base item brings: its texts go into the object it exports (the
        // list it declares).
        const there = files.get(target);
        const merged = there === null ? null : mergeCodeTexts(target, there, m.texts, m.nested);
        if (!merged) {
          const none = textsFormat(target) === 'cpp' ? 'declares no list of texts (… = std::to_array<Text>({ … });)' : 'exports no object of texts (export const … = { … })';
          throw new BodyshellError('E_EXISTS', `${from}: its texts go into ${target}, which ${there === null ? 'the project lacks' : none}`, {
            hint: 'The base item brings this file: add it first, or restore the file it brought.',
            details: { files: [target] },
          });
        }
        if (merged.added) {
          files.set(target, merged.text);
          texts += merged.added;
          changes.texts += merged.added;
        }
        continue;
      }
      if (target.endsWith('.json')) {
        const there = files.get(target);
        const merged = mergeJson(there ?? '', m.texts, target, m.flat);
        if (merged) {
          files.set(target, merged.text);
          texts += merged.added;
          changes.texts += merged.added;
        } else if (there === null) files.set(target, '{}\n');
        continue;
      }
      const text = files.get(target) ?? '';
      if (m.keyed) {
        if (files.get(target) === null) files.set(target, '');
        const merged = mergeKeyedTexts(text, m.texts);
        if (merged.added) {
          files.set(target, merged.text);
          texts += merged.added;
          changes.texts += merged.added;
        }
        continue;
      }
      const have = textsOf(target, text);
      const missing = Object.entries(m.texts).filter(([en]) => !have.has(en));
      if (files.get(target) === null) files.set(target, textsFormat(target) === 'toml' || !textsFormat(target) ? '' : addTexts('', target, m.language, []));
      if (missing.length) {
        files.set(target, addTexts(files.get(target) ?? '', target, m.language, missing));
        texts += missing.length;
        changes.texts += missing.length;
      }
    }
    let cursor: { file: string; end: number } | null = null;
    const register = (item.register ?? []).map((r) => ({ ...r, anchor: r.anchor === null ? null : fill(r.anchor, item), line: fill(r.line, item) }));
    for (const r of runsOf(register)) {
      const target = place(r.file, from);
      const after = r.follows && cursor?.file === target ? cursor.end : undefined;
      const done = insertRun(files.get(target) ?? '', r.anchor, r.lines, after);
      cursor = { file: target, end: done.end };
      if (done.text !== null) {
        files.set(target, done.text);
        changes.lines++;
      }
    }
    if (files.changed.size > before || changes.files + changes.crates + changes.texts + changes.lines > 0) touched.add(item.name);
  }

  if (conflicts.length && !o.dryRun) {
    throw new BodyshellError('E_EXISTS', `These files are already in the project with other content: ${conflicts.join(', ')}`, {
      hint: 'Move or rename them, or compare them with the item\'s files; nothing was written.',
      details: { files: conflicts },
    });
  }
  const names = order.map((l) => l.item.name);
  const result: NativeAddResult = {
    components: names.filter((n) => asked.has(n) && touched.has(n)),
    brought: names.filter((n) => !asked.has(n) && touched.has(n)),
    present: names.filter((n) => asked.has(n) && !touched.has(n)),
    files: [...files.changed].sort(),
    crates,
    pip: pipAdded,
    nuget: nugetAdded,
    go: goAdded,
    npm: npmAdded,
    texts,
    toolkit,
    conflicts,
  };
  if (o.dryRun) {
    o.log(`Would install ${[...result.components, ...result.brought].join(', ') || 'nothing'}: ${result.files.length} files${conflicts.length ? `; ${conflicts.length} already there with other content (${conflicts.join(', ')})` : ''}.`);
    return result;
  }
  files.write();
  for (const n of result.present) o.log(`${n} is already in the project.`);
  if (result.components.length || result.brought.length) {
    const others = result.brought.filter((n) => n !== BASE_ITEM);
    const base = result.brought.includes(BASE_ITEM) ? ['the base item'] : [];
    const withWhat = [...base, ...others];
    o.log(`Installed ${result.components.join(', ') || 'what they need'}${withWhat.length ? ` (with ${withWhat.join(', ')})` : ''}, for ${toolkit.crate} ${toolkit.version}.`);
    o.log(`${result.files.length} files changed${crates.length ? `; crates added to Cargo.toml: ${crates.join(', ')}` : ''}${pipAdded.length ? `; packages added to pyproject.toml: ${pipAdded.join(', ')}` : ''}${nugetAdded.length ? `; NuGet packages added: ${nugetAdded.join(', ')}` : ''}${goAdded.length ? `; modules added to go.mod: ${goAdded.join(', ')} (run "go mod tidy")` : ''}${npmAdded.length ? `; packages added to package.json: ${npmAdded.join(', ')} (install them: "${nodeInstaller(o.projectDir)} install")` : ''}${texts ? `; ${texts} texts translated` : ''}.`);
  }
  return result;
}

/** The item a file or address names, for a project made by create-bodyshell, which adds it by its name. */
export async function readItemReference(ref: string, cwd: string): Promise<NativeItem> {
  return (await loadItem(ref, undefined, cwd)).item;
}

/**
 * Where items named by name are, for a project not made by create-bodyshell: --registry as given; else the native
 * registry of --stack, or of the one template whose toolkit the project uses, in the local checkout (--source) or on
 * GitHub. Undefined when nothing says.
 */
export function nativeRegistryOf(o: { projectDir: string; registry?: string; stack?: string; source?: string; repo: string; ref?: string; version?: string }): string | undefined {
  if (o.registry) return o.registry;
  let stack = o.stack;
  if (!stack && o.source) {
    const uses = localStacks(o.source).filter((m) => {
      const r = m.components?.registry;
      if (r?.format !== 'native' || !r.toolkit) return false;
      return (toolkitVersions(o.projectDir, r.toolkit)?.versions.length ?? 0) > 0;
    });
    if (uses.length === 1) stack = uses[0]!.stack;
    else if (uses.length > 1) {
      throw new BodyshellError('E_USAGE', `Several templates are written for this project's toolkit: ${uses.map((m) => m.stack).join(', ')}`, {
        hint: 'Choose one with --stack <stack>.',
      });
    }
  }
  if (!stack) return undefined;
  if (o.source) return join(resolve(o.source), 'registry', stack);
  const ref = o.version ? `${stack}-v${o.version}` : (o.ref ?? 'main');
  return `https://raw.githubusercontent.com/${o.repo}/${ref}/registry/${stack}/`;
}
