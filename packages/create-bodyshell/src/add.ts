// Adds modules or single components to a project made by create-bodyshell. The template is generated
// twice, as the project stands and with what is added; the difference is applied to the project as a
// patch, with a three-way merge where the project changed the same lines.
//
// A component brings its files, the components and shared files it needs, its npm packages, and the
// translation files as its module has them, so that its texts exist in every language. What it brings to
// shared files (a registration line, a crate, its texts) sits in blocks marked `component:<name>`, which
// the second generation keeps; a translation file that marks its texts so gets the component's texts alone.

import { execFileSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { loadCatalog, ownersOf, coveredBy, type Catalog } from './components.js';
import { BodyshellError } from './errors.js';
import { generate, hasComponentMarkers, RECORD_FILE, templateFiles } from './generate.js';
import { matches } from './glob.js';
import { isFlatJson, jsonKeyTexts } from './native.js';
import { mergeJson } from './native-add.js';
import { closeModules, type Manifest } from './manifest.js';
import type { AppNames } from './names.js';
import { deriveNames, fill } from './names.js';
import { localSource, remoteSource, type TemplateSource } from './source.js';

export interface ProjectRecord {
  template: string;
  version: string | null;
  ref: string;
  commit: string | null;
  repository: string | null;
  profile: string;
  modules: string[];
  /** Components added one by one, beyond the modules. */
  components?: string[];
  /** The commands that check the project (`create-bodyshell verify`), from the template's manifest. */
  verify?: string[];
  name: string;
  names?: AppNames;
  createdWith: string;
}

/** The project's bodyshell.json; E_NOT_A_PROJECT when it is missing or cannot be read. */
export function readRecord(projectDir: string, command: string): ProjectRecord {
  const path = join(projectDir, RECORD_FILE);
  if (!existsSync(path)) {
    throw new BodyshellError('E_NOT_A_PROJECT', `No ${RECORD_FILE} here: run "${command}" at the root of a project made by create-bodyshell`, {
      hint:
        command === 'add'
          ? 'Run it where bodyshell.json is. A React, Vue or Svelte project made otherwise takes the components with shadcn, shadcn-vue or shadcn-svelte (see the registry README); a Node project that takes native items names their registry (--stack <stack> or --registry <folder or address>).'
          : undefined,
    });
  }
  try {
    return JSON.parse(readFileSync(path, 'utf8')) as ProjectRecord;
  } catch (e) {
    throw new BodyshellError('E_NOT_A_PROJECT', `${RECORD_FILE} cannot be read: ${(e as Error).message}`, {
      hint: `Restore ${RECORD_FILE} from git: create-bodyshell writes it and reads it, nobody else.`,
    });
  }
}

/** What `add` did. */
export interface AddResult {
  /** Modules added, those they need included. */
  modules: string[];
  /** Components added one by one. */
  components: string[];
  /** Components that came with them, because they need them. */
  brought: string[];
  /** Names asked for that the project already has. */
  present: string[];
  /** Files the patch changed, relative to the project. */
  files: string[];
  /** package.json changed: the dependencies need installing again. */
  reinstall: boolean;
  /** With --dry-run, what would happen, nothing being written. */
  preview?: {
    /** Files the patch does not apply to as they stand: a three-way merge may settle them, or leave conflicts. */
    conflicts: string[];
    /** Tracked files with changes not yet committed, which "add" would refuse. */
    uncommitted: string[];
    /** npm packages package.json would gain. */
    packages: string[];
  };
}

/** The names of the dependencies a package.json lists, or none when there is no such file. */
function dependencies(text: string | null): string[] {
  if (!text) return [];
  const pkg = JSON.parse(text) as Record<string, Record<string, string> | undefined>;
  return ['dependencies', 'devDependencies', 'optionalDependencies'].flatMap((k) => Object.keys(pkg[k] ?? {}));
}

// A folder without a repository of its own is not looked up in the folders above it: a project inside another
// repository (a monorepo, a checkout's build folder) would make `git apply` read the patch's paths from that
// repository's root and skip every file outside the project's folder, saying nothing.
function git(cwd: string, ...args: string[]): string {
  const env = existsSync(join(cwd, '.git')) ? process.env : { ...process.env, GIT_CEILING_DIRECTORIES: dirname(resolve(cwd)) };
  return execFileSync('git', args, { cwd, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 256 * 1024 * 1024 });
}

// `git apply` writes lines as git's settings ask: where core.autocrlf is true (Git for Windows sets it), every file it
// touches would end its lines in CRLF, beside the line feeds the project was made with. With `input`, it reads CRLF as
// line feeds and writes line feeds, as the template has them; a file whose lines all ended in CRLF gets them back.
const APPLY = ['-c', 'core.autocrlf=input', 'apply'];

/** Whether every line of a text ends in CRLF. Read as latin1, which keeps every byte. */
const crlfOnly = (text: string) => text.includes('\r\n') && !/(^|[^\r])\n/.test(text);

/** The files of a project, among those named, whose lines all end in CRLF. */
function crlfFiles(projectDir: string, files: string[]): string[] {
  return files.filter((f) => {
    const path = join(projectDir, f);
    if (!existsSync(path)) return false;
    const text = readFileSync(path, 'latin1');
    return !text.includes('\0') && crlfOnly(text);
  });
}

/** Gives back CRLF to the files that had them before the patch. */
function restoreCrlf(projectDir: string, files: string[]): void {
  for (const f of files) {
    const path = join(projectDir, f);
    if (!existsSync(path)) continue;
    const text = readFileSync(path, 'latin1');
    if (!crlfOnly(text)) writeFileSync(path, text.replace(/\r?\n/g, '\r\n'), 'latin1');
  }
}

/** Whether the repository has a first commit (a project made where git had no name to commit with has none). */
function hasCommit(cwd: string): boolean {
  try {
    git(cwd, 'rev-parse', '--verify', '-q', 'HEAD');
    return true;
  } catch {
    return false;
  }
}

function walk(root: string, dir = root, out: string[] = []): string[] {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, e.name);
    if (e.isDirectory()) walk(root, full, out);
    else out.push(relative(root, full).split(sep).join('/'));
  }
  return out;
}

/** Where a template path lands in a project, after the identity's folder and file renames. */
export function projectPath(manifest: Manifest, names: AppNames, path: string): string {
  let out = path;
  for (const r of manifest.identity.renames ?? []) {
    const to = fill(r.to, names);
    if (out === r.from) out = to;
    else if (out.startsWith(`${r.from}/`)) out = to + out.slice(r.from.length);
  }
  return out;
}

/** Adds the npm packages a project lacks, with the version the template asks for. */
function addPackages(projectDir: string, templatePkgPath: string, packages: string[]): void {
  const pkgPath = join(projectDir, 'package.json');
  if (!packages.length || !existsSync(pkgPath) || !existsSync(templatePkgPath)) return;
  const raw = readFileSync(pkgPath, 'utf8');
  const pkg = JSON.parse(raw) as Record<string, Record<string, string> | undefined>;
  const tpl = JSON.parse(readFileSync(templatePkgPath, 'utf8')) as Record<string, Record<string, string> | undefined>;
  const fields = ['dependencies', 'devDependencies', 'optionalDependencies'] as const;
  let changed = false;
  for (const name of packages) {
    if (fields.some((f) => pkg[f]?.[name])) continue;
    const field = fields.find((f) => tpl[f]?.[name]);
    if (!field) continue;
    const deps = { ...(pkg[field] ?? {}), [name]: tpl[field]![name]! };
    pkg[field] = Object.fromEntries(Object.entries(deps).sort(([a], [b]) => a.localeCompare(b)));
    changed = true;
  }
  if (!changed) return;
  const indent = /^(\s+)"/m.exec(raw)?.[1] ?? '  ';
  writeFileSync(pkgPath, JSON.stringify(pkg, null, indent) + (raw.endsWith('\n') ? '\n' : ''));
}

/** The record with the components after the modules, or without the key when there are none. */
function withComponents(record: ProjectRecord, components: string[]): ProjectRecord {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(record)) {
    if (k === 'components') continue;
    out[k] = v;
    if (k === 'modules' && components.length) out['components'] = components;
  }
  return out as unknown as ProjectRecord;
}

interface StateContext {
  manifest: Manifest;
  catalog: Catalog;
  templateDir: string;
  names: AppNames;
  record: ProjectRecord;
  work: string;
}

/**
 * Writes into `dir` what a project with these modules and components holds: the template generated
 * with the modules, plus the components' files and the translation files from a generation that also
 * has the components' modules.
 */
function buildState(ctx: StateContext, dir: string, modules: string[], components: string[]): void {
  const { manifest: m, record } = ctx;
  // Blocks marked `component:<name>` stay for the components the project keeps, whichever modules a generation has.
  const gen = (target: string, mods: string[]) =>
    generate({
      manifest: m,
      templateDir: ctx.templateDir,
      targetDir: target,
      modules: mods,
      components,
      componentModules: modules,
      profile: record.profile,
      names: ctx.names,
      origin: { version: record.version, ref: record.ref, commit: record.commit, repo: record.repository },
      cliVersion: record.createdWith.replace(/^create-bodyshell@/, ''),
    });
  gen(dir, modules);
  // A project made before bodyshell.json listed its checks keeps the shape it has, so that the patch applies.
  if (record.verify === undefined) {
    const recordPath = join(dir, RECORD_FILE);
    const generated = JSON.parse(readFileSync(recordPath, 'utf8')) as ProjectRecord;
    delete generated.verify;
    writeFileSync(recordPath, JSON.stringify(generated, null, 2) + '\n');
  }
  if (!components.length) return;

  const closure = ctx.catalog.closure(components);
  const withOwners = closeModules(m, [...modules, ...closure.files.flatMap((f) => ownersOf(m, f))]);
  const full = mkdtempSync(join(ctx.work, 'full-'));
  gen(full, withOwners);
  const place = (from: string, to: string) => {
    mkdirSync(dirname(to), { recursive: true });
    copyFileSync(from, to);
  };
  for (const file of closure.files) {
    const at = projectPath(m, ctx.names, file);
    if (!existsSync(join(dir, at)) && existsSync(join(full, at))) place(join(full, at), join(dir, at));
  }
  const globs = (m.components?.messages ?? []).map((g) => projectPath(m, ctx.names, g));
  // A translation file that marks its texts by component already holds the components' texts in the generation
  // above: the one with their modules would also bring the texts of those modules' pages, which the project lacks.
  const byComponent = new Set(
    templateFiles(ctx.templateDir, m)
      .filter((f) => (m.components?.messages ?? []).some((g) => matches(g, f)))
      .filter((f) => hasComponentMarkers(readFileSync(join(ctx.templateDir, f), 'utf8')))
      .map((f) => projectPath(m, ctx.names, f)),
  );
  // A JSON translation file holds no marker: the components bring the texts under their keys (messageKeys), merged
  // into the project's file of the same name, which is made when it lacks it; the rest of the file belongs to pages.
  // (Where no component names keys, as in the web templates, the file comes whole.)
  const keyed = Object.values(m.components?.items ?? {}).some((i) => i.messageKeys?.length);
  const keys = closure.components.flatMap((n) => m.components?.items?.[n]?.messageKeys ?? []);
  for (const file of walk(full)) {
    if (!globs.some((g) => matches(g, file)) || byComponent.has(file)) continue;
    if (!keyed || !file.endsWith('.json')) {
      place(join(full, file), join(dir, file));
      continue;
    }
    const data: unknown = JSON.parse(readFileSync(join(full, file), 'utf8'));
    const texts = Object.assign({}, ...keys.map((k) => jsonKeyTexts(data, k, file) ?? {})) as Record<string, string>;
    if (!Object.keys(texts).length) continue;
    const there = existsSync(join(dir, file)) ? readFileSync(join(dir, file), 'utf8') : '';
    const merged = mergeJson(there, texts, file, isFlatJson(data));
    if (merged) {
      mkdirSync(dirname(join(dir, file)), { recursive: true });
      writeFileSync(join(dir, file), merged.text);
    }
  }
  addPackages(dir, join(full, 'package.json'), closure.npm);

  const recordPath = join(dir, RECORD_FILE);
  const generated = JSON.parse(readFileSync(recordPath, 'utf8')) as ProjectRecord;
  writeFileSync(recordPath, JSON.stringify(withComponents(generated, components), null, 2) + '\n');
}

export async function addToProject(o: {
  projectDir: string;
  names: string[];
  source?: string;
  repo: string;
  log: (msg: string) => void;
  /** Work out the patch and whether it applies, and write nothing. */
  dryRun?: boolean;
}): Promise<AddResult> {
  const record = readRecord(o.projectDir, 'add');
  const names = record.names ?? deriveNames(record.name);

  let tpl: TemplateSource;
  if (o.source) tpl = localSource(o.source, record.template);
  else if (record.version) tpl = await remoteSource(record.repository ?? o.repo, record.template, { version: record.version, log: o.log });
  else tpl = await remoteSource(record.repository ?? o.repo, record.template, { ref: record.commit ?? record.ref, log: o.log });

  const work = mkdtempSync(join(tmpdir(), 'create-bodyshell-add-'));
  try {
    const m = tpl.manifest;
    const catalog = loadCatalog(m, tpl.dir);

    // Each name is a module or a component; modules come first.
    const wantedModules: string[] = [];
    const wantedComponents: string[] = [];
    const unknown: string[] = [];
    for (const n of o.names) {
      if (m.modules[n]) wantedModules.push(n);
      else {
        const c = catalog.find(n);
        if (c) wantedComponents.push(c.name);
        else unknown.push(n);
      }
    }
    if (unknown.length) {
      const suggestions = [...new Set(unknown.flatMap((n) => catalog.suggest(n)))];
      throw new BodyshellError('E_UNKNOWN_MODULE', `Unknown module or component: ${unknown.join(', ')}`, {
        hint:
          `Modules: ${Object.keys(m.modules).join(', ')}. ` +
          (suggestions.length ? `Did you mean ${suggestions.join(', ')}? ` : '') +
          `The components: npx create-bodyshell list --stack ${m.stack} --components`,
        details: { unknown, suggestions, modules: Object.keys(m.modules) },
      });
    }

    const beforeModules = record.modules;
    const beforeComponents = record.components ?? [];
    const afterModules = closeModules(m, [...beforeModules, ...wantedModules]);
    const present: string[] = wantedModules.filter((n) => beforeModules.includes(n));
    for (const c of wantedComponents) {
      if (coveredBy(m, catalog.closure([c]), beforeModules) || beforeComponents.includes(c)) {
        present.push(c);
        o.log(`${c} is already in the project.`);
      }
    }
    // A component its modules now bring is no longer listed on its own.
    const afterComponents = [...new Set([...beforeComponents, ...wantedComponents])].filter(
      (c) => catalog.components.has(c) && !coveredBy(m, catalog.closure([c]), afterModules),
    );
    const addedModules = afterModules.filter((n) => !beforeModules.includes(n));
    const addedComponents = afterComponents.filter((n) => !beforeComponents.includes(n));
    if (!addedModules.length && !addedComponents.length) {
      o.log('Nothing to add: the project already has these.');
      const nothing = { conflicts: [], uncommitted: [], packages: [] };
      return { modules: [], components: [], brought: [], present, files: [], reinstall: false, ...(o.dryRun ? { preview: nothing } : {}) };
    }

    // The patch merges into the project's files: changes not yet committed would mix with it.
    const isRepo = existsSync(join(o.projectDir, '.git'));
    let dirty: string[] = [];
    if (isRepo && hasCommit(o.projectDir)) {
      dirty = git(o.projectDir, 'status', '--porcelain', '--untracked-files=no')
        .split('\n')
        .filter(Boolean)
        .map((l) => l.slice(3));
      if (dirty.length && !o.dryRun) {
        throw new BodyshellError('E_DIRTY_TREE', `The project has changes not yet committed: ${dirty.slice(0, 5).join(', ')}${dirty.length > 5 ? '…' : ''}`, {
          details: { files: dirty },
        });
      }
    }

    const ctx: StateContext = { manifest: m, catalog, templateDir: tpl.dir, names, record, work };
    // Old and new states as two commits of a scratch repository: their diff is the patch.
    const scratch = join(work, 'diff');
    buildState(ctx, scratch, beforeModules, beforeComponents);
    git(scratch, 'init', '-q', '-b', 'main');
    git(scratch, 'add', '-A');
    git(scratch, '-c', 'user.name=create-bodyshell', '-c', 'user.email=create-bodyshell@localhost', 'commit', '-q', '-m', 'before');
    for (const e of readdirSync(scratch)) if (e !== '.git') rmSync(join(scratch, e), { recursive: true, force: true });
    const next = join(work, 'next');
    buildState(ctx, next, afterModules, afterComponents);
    cpSync(next, scratch, { recursive: true });
    git(scratch, 'add', '-A');
    const patch = git(scratch, 'diff', '--cached', '--binary');
    const changed = git(scratch, 'diff', '--cached', '--name-only').split('\n').filter(Boolean);
    const patchPath = join(work, 'add.patch');
    writeFileSync(patchPath, patch);
    const brought = addedComponents.length
      ? catalog
          .closure(addedComponents)
          .components.filter((c) => !addedComponents.includes(c) && !beforeComponents.includes(c) && !coveredBy(m, catalog.closure([c]), beforeModules))
      : [];

    if (o.dryRun) {
      // Whether the patch applies as the files stand; the files it fails on would need a three-way merge.
      let conflicts: string[] = [];
      try {
        git(o.projectDir, ...APPLY, '--check', '--whitespace=nowarn', patchPath);
      } catch (e) {
        const stderr = (e as { stderr?: string }).stderr ?? '';
        conflicts = [...new Set([...stderr.matchAll(/^error: (?:patch failed: )?(.+?)(?::\d+)?(?:: .*)?$/gm)].map((x) => x[1]!))].filter((f) => changed.includes(f));
      }
      const before = (() => {
        try {
          return git(scratch, 'show', 'HEAD:package.json');
        } catch {
          return null;
        }
      })();
      const after = existsSync(join(next, 'package.json')) ? readFileSync(join(next, 'package.json'), 'utf8') : null;
      const had = new Set(dependencies(before));
      const packages = dependencies(after).filter((p) => !had.has(p)).sort();
      o.log(`Would add ${[...addedModules, ...addedComponents].join(', ')}: ${changed.length} files${conflicts.length ? `, ${conflicts.length} that would need a merge (${conflicts.join(', ')})` : ''}.`);
      return {
        modules: addedModules,
        components: addedComponents,
        brought,
        present,
        files: changed,
        reinstall: changed.includes('package.json'),
        preview: { conflicts, uncommitted: dirty, packages },
      };
    }

    const added = [...addedModules, ...addedComponents];
    const crlf = crlfFiles(o.projectDir, changed);
    try {
      git(o.projectDir, ...APPLY, ...(isRepo ? ['--3way'] : []), '--whitespace=nowarn', patchPath);
      restoreCrlf(o.projectDir, crlf);
    } catch (e) {
      restoreCrlf(o.projectDir, crlf);
      const kept = join(o.projectDir, `bodyshell-add-${added.join('-')}.patch`);
      writeFileSync(kept, patch);
      const reason = (e as { stderr?: string }).stderr?.trim() ?? 'unknown error';
      throw new BodyshellError('E_CONFLICT', `The patch did not apply cleanly (${reason}). It is saved as ${kept}`, {
        hint: `Resolve the conflicts ("git status" lists the files), then delete ${relative(o.projectDir, kept)}.`,
        details: { patch: kept, files: changed },
      });
    }
    if (addedModules.length) o.log(`Added the module${addedModules.length > 1 ? 's' : ''} ${addedModules.join(', ')}.`);
    if (addedComponents.length) o.log(`Added ${addedComponents.join(', ')}${brought.length ? ` (with ${brought.join(', ')})` : ''}.`);
    o.log(`${changed.length} files changed. Review them with "git status" and "git diff".`);
    const reinstall = changed.includes('package.json');
    if (reinstall) o.log('package.json changed: install the dependencies again.');
    return { modules: addedModules, components: addedComponents, brought, present, files: changed, reinstall };
  } finally {
    rmSync(work, { recursive: true, force: true });
    tpl.dispose();
  }
}
