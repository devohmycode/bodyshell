#!/usr/bin/env node
// create-bodyshell: one command to start an app from a Bodyshell UI template, with only the
// components of the chosen profile.
//
// With --json, a command prints one object on standard output, `{ "ok": true, … }`, or `{ "ok": false,
// "error": { "code", "message", "hint" } }` when it fails, and its progress on standard error. schema/
// describes each answer; errors.ts lists the codes.

import { execSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { addToProject, readRecord } from './add.js';
import { loadApiParser } from './api.js';
import { checkTemplates } from './check.js';
import { CMAKE_LISTS } from './cmake.js';
import { loadCatalog, modulesOf } from './components.js';
import { buildDocs } from './docs.js';
import { asBodyshellError, BodyshellError, type ErrorCode, type ErrorExtra } from './errors.js';
import { generate, isEmptyDir, RECORD_FILE } from './generate.js';
import { GO_MOD } from './gomod.js';
import { applicable, resolveModules, type Conditional, type Manifest } from './manifest.js';
import { deriveNames, fill } from './names.js';
import { addNativeItems, csprojIn, isItemReference, nativeRegistryOf, readItemReference } from './native-add.js';
import { ask, bold, choose, confirm, dim, green, red } from './prompt.js';
import { serveMcp } from './mcp.js';
import { recommend } from './recommend.js';
import { buildRegistries } from './registry.js';
import { scaffold } from './scaffold.js';
import { DEFAULT_REPO, localSource, localStacks, remoteSource, remoteStacks, remoteVersions, type TemplateSource } from './source.js';
import { buildTokens } from './tokens.js';
import { runVerify } from './verify.js';

const CLI_VERSION = (JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { version: string }).version;

const HELP = `${bold('create-bodyshell')} ${CLI_VERSION} — start an app from a Bodyshell UI template

Usage
  npx create-bodyshell [folder] [options]      create a project (asks for what is missing)
  npx create-bodyshell recommend --needs <needs>
                                             the templates ranked for these needs, e.g. desktop,agent-ui,rust,
                                             with the command that creates the project ("recommend" alone: the needs)
  npx create-bodyshell list [--stack <stack>]  show templates, profiles and modules
  npx create-bodyshell list --stack <stack> --components
                                             show the components that can be added one by one
  npx create-bodyshell mcp [--source <path>]   the same tools as an MCP server over stdio, for assistants
                                             without a terminal (create and add write only in its roots)
  npx create-bodyshell add <name...>           add modules or components to a project made by create-bodyshell
  npx create-bodyshell add <name|file|url...>  in a native project made otherwise (Cargo.lock, uv.lock, a .csproj,
                                             pubspec.yaml, go.mod, CMakeLists.txt, or package.json with --stack
                                             or --registry),
                                             install native registry items, the base item first
  npx create-bodyshell verify                  run the checks of a project made by create-bodyshell (types, build, texts)
  npx create-bodyshell show <component> [--stack <stack>]
                                             a component: what it is, its props, events, slots and texts
  npx create-bodyshell new page <name> [--title <text>] [--title-fr <text>] [--icon <icon>]
  npx create-bodyshell new component <name> [--title <text>] [--title-fr <text>]
                                             a page or a component shaped as the template's own, with its
                                             texts and its place in the navigation or the gallery (React, Vue)

Options
  -s, --stack <stack>      the template, e.g. vue, react, avalonia, gpui-ce or ratatui ("list" shows them all)
  -p, --profile <profile>  minimal, agent, files or full (see "list")
      --with <modules>     extra modules, comma separated
      --without <modules>  modules to leave out, comma separated
      --demo               keep the component gallery for the kept modules
  -n, --name <name>        display name (default: from the folder name)
      --id <id>            app identifier (default: com.example.<folder>)
      --version <x.y.z>    template release (default: the latest)
      --ref <ref>          a branch, tag or commit instead of a release
      --repo <owner/name>  template repository (default: ${DEFAULT_REPO})
      --source <path>      use a local checkout of the repository instead of GitHub
      --registry <where>   "add" outside a project made by create-bodyshell: the folder or address of the
                           native registry that items named by name come from (default: from --stack)
      --install            install dependencies once created
      --dry-run            creating a project, "add": say what would be written, and write nothing
      --no-git             do not create a git repository
  -y, --yes                take the defaults instead of asking
      --needs <needs>      "recommend": what the app needs, comma separated
      --title <text>       "new": the English name shown (default: from the name)
      --title-fr <text>    "new": the French one (default: the English one, to translate)
      --description <text> "new": what it is for, the comment its file opens with
      --icon <icon>        "new page": its Lucide icon in the navigation (default: FileText)
      --json               one JSON object on standard output, progress on standard error, never a question;
                           a failure gives { ok: false, error: { code, message, hint } } (see the README)
  -h, --help               show this help

Examples
  npx create-bodyshell my-agent --stack vue --profile agent
  npx create-bodyshell explorer --stack avalonia --profile files --version 1.0.0
  npx create-bodyshell tool --stack gpui-ce --profile minimal --with gallery
  npx create-bodyshell add code-block prompt-input      (inside a project)
`;

/** --json: answers and errors as JSON on standard output, the rest on standard error. */
let json = false;

function list(value: string | undefined): string[] {
  return value ? value.split(',').map((s) => s.trim()).filter(Boolean) : [];
}

function fail(code: ErrorCode, message: string, extra?: ErrorExtra): never {
  throw new BodyshellError(code, message, extra);
}

/** A command's answer, with --json. */
function emit(answer: Record<string, unknown>): void {
  process.stdout.write(`${JSON.stringify({ ok: true, ...answer }, null, 2)}\n`);
}

function report(e: unknown): never {
  const error = asBodyshellError(e);
  if (json) process.stdout.write(`${JSON.stringify({ ok: false, error: error.toJSON() }, null, 2)}\n`);
  else process.stderr.write(`${red('error')} ${error.message} ${dim(`[${error.code}]`)}\n${dim('hint')}  ${error.hint}\n`);
  process.exit(1);
}

function hasCommand(cmd: string): boolean {
  // On Windows through the shell, as one command line: Node deprecates arguments passed beside `shell: true`.
  const r = process.platform === 'win32' ? spawnSync(`${cmd} --version`, { stdio: 'ignore', shell: true }) : spawnSync(cmd, ['--version'], { stdio: 'ignore' });
  return r.status === 0;
}

function describe(m: Manifest): string {
  const lines = [`${bold(m.stack)}  ${m.title}  ${dim(m.description)}`];
  const f = m.facets;
  if (f) {
    const shell = f.desktopShell ? `, ${f.desktopShell} shell` : '';
    lines.push(`  runs on: ${f.platforms.join(', ')} · ${f.languages.join(', ')} · drawn by ${f.rendering.join(', ')}${shell} · ${f.maturity}`);
    lines.push(`  for:     ${f.pros.join(' ')}`);
    lines.push(`  against: ${f.cons.join(' ')}`);
  }
  const needs = applicable(m.requirements, Object.keys(m.modules));
  if (needs.length) lines.push(`  needs: ${needs.join('; ')}`);
  lines.push('  profiles:');
  for (const [name, p] of Object.entries(m.profiles)) {
    const mods = p.modules.includes('*') ? 'every module' : p.modules.join(', ');
    lines.push(`    ${name.padEnd(9)} ${p.description} ${dim(`(${mods})`)}`);
  }
  lines.push('  modules:');
  for (const [name, mod] of Object.entries(m.modules)) {
    const when = mod.required ? dim(' (always)') : mod.onRequest ? dim(` (only with --with ${name})`) : '';
    lines.push(`    ${name.padEnd(9)} ${mod.description}${when}`);
  }
  if (m.components) lines.push(`  components: one by one with "add"; see "list --stack ${m.stack} --components"`);
  return lines.join('\n');
}

/** Why each module is kept: the profile, --with, required by the template, or needed by another kept module. */
function whyKept(m: Manifest, profile: string, added: string[], kept: string[]): Record<string, string> {
  const listed = m.profiles[profile]?.modules ?? [];
  const fromProfile = listed.includes('*') ? Object.keys(m.modules).filter((n) => !m.modules[n]!.onRequest) : listed;
  return Object.fromEntries(
    kept.map((n) => {
      if (fromProfile.includes(n)) return [n, `the ${profile} profile`];
      if (added.includes(n)) return [n, '--with'];
      if (m.modules[n]?.required) return [n, 'required by the template'];
      const by = kept.find((k) => m.modules[k]?.requires?.includes(n));
      return [n, by ? `needed by ${by}` : 'kept'];
    }),
  );
}

const conditions = (items: Conditional[] | undefined) =>
  (items ?? []).map((c) => (typeof c === 'string' ? { text: c, when: null } : { text: c.text, when: c.when }));

/** A template as `list --json` gives it (schema/list.schema.json). */
function templateInfo(m: Manifest, releases: string[] | null): Record<string, unknown> {
  return {
    stack: m.stack,
    title: m.title,
    description: m.description,
    defaultProfile: m.defaultProfile,
    profiles: Object.entries(m.profiles).map(([name, p]) => ({ name, title: p.title, description: p.description, modules: resolveModules(m, name).modules })),
    modules: Object.entries(m.modules).map(([name, mod]) => ({ name, description: mod.description, required: mod.required === true, requires: mod.requires ?? [] })),
    requirements: conditions(m.requirements),
    facets: m.facets ?? null,
    components: Boolean(m.components),
    registry: m.components?.registry?.format ?? null,
    releases,
  };
}

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  json = argv.includes('--json');
  if (argv.length === 1 && (argv[0] === '--version' || argv[0] === '-v')) {
    process.stdout.write(`${CLI_VERSION}\n`);
    return;
  }

  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        stack: { type: 'string', short: 's' },
        profile: { type: 'string', short: 'p' },
        with: { type: 'string' },
        without: { type: 'string' },
        demo: { type: 'boolean' },
        name: { type: 'string', short: 'n' },
        id: { type: 'string' },
        version: { type: 'string' },
        ref: { type: 'string' },
        repo: { type: 'string' },
        source: { type: 'string' },
        registry: { type: 'string' },
        out: { type: 'string' },
        install: { type: 'boolean' },
        'dry-run': { type: 'boolean' },
        'no-install': { type: 'boolean' },
        'no-git': { type: 'boolean' },
        components: { type: 'boolean' },
        check: { type: 'boolean' },
        json: { type: 'boolean' },
        needs: { type: 'string' },
        title: { type: 'string' },
        'title-fr': { type: 'string' },
        description: { type: 'string' },
        icon: { type: 'string' },
        yes: { type: 'boolean', short: 'y' },
        help: { type: 'boolean', short: 'h' },
      },
    });
  } catch (e) {
    fail('E_USAGE', (e as Error).message);
  }
  const { values: o, positionals } = parsed;
  if (o.help) {
    process.stdout.write(HELP);
    return;
  }

  const repo = o.repo ?? process.env.BODYSHELL_REPO ?? DEFAULT_REPO;
  const source = o.source ?? process.env.BODYSHELL_SOURCE;
  const interactive = !o.yes && !json && process.stdin.isTTY === true;
  const log = (msg: string) => (json ? process.stderr : process.stdout).write(`${msg}\n`);

  const command = positionals[0];
  if (command === 'list') {
    if (o.components && !o.stack) fail('E_USAGE', 'Name the stack whose components to list, e.g. "--stack react --components"');
    const manifests = source ? localStacks(resolve(source)) : await remoteStacks(repo, o.ref ?? 'main');
    const shown = o.stack ? manifests.filter((m) => m.stack === o.stack) : manifests;
    if (!shown.length) {
      const stacks = manifests.map((m) => m.stack);
      if (o.stack) fail('E_UNKNOWN_STACK', `No "${o.stack}" template`, { hint: `Choose one of: ${stacks.join(', ')}.`, details: { stack: o.stack, stacks } });
      if (source) fail('E_USAGE', `No template under ${resolve(source)}`, { hint: 'Give --source the root of a checkout of the repository.' });
      fail('E_NOT_FOUND', `No template in ${repo} at ${o.ref ?? 'main'}`);
    }
    if (o.components) {
      const stack = o.stack!;
      const tpl = source ? localSource(resolve(source), stack) : await remoteSource(repo, stack, { version: o.version, ref: o.ref, log: () => {} });
      try {
        const catalog = loadCatalog(tpl.manifest, tpl.dir);
        const components = [...catalog.components.values()];
        if (json) {
          emit({
            stack,
            components: components.map((c) => ({
              name: c.name,
              title: c.title,
              description: c.description,
              aliases: c.aliases,
              modules: modulesOf(tpl.manifest, catalog, c.name),
              requires: c.requires,
              files: c.files,
              npm: c.npm,
            })),
          });
          return;
        }
        if (!catalog.size) log(`The ${stack} template lists no single components; add its modules instead.`);
        const width = Math.max(0, ...components.map((c) => c.name.length)) + 2;
        for (const c of components) {
          const mods = modulesOf(tpl.manifest, catalog, c.name);
          // A component answers to its aliases too: the common names of docs/gui-components.md, among others.
          const also = c.aliases.length ? dim(` (or ${c.aliases.join(', ')})`) : '';
          log(`${c.name.padEnd(width)}${dim(`[${mods.length ? mods.join(', ') : 'core'}]`)} ${c.description || c.title}${also}`);
        }
      } finally {
        tpl.dispose();
      }
      return;
    }
    const releases = new Map<string, string[] | null>();
    for (const m of shown) releases.set(m.stack, source ? null : await remoteVersions(repo, m.stack).catch(() => []));
    if (json) {
      emit({ templates: shown.map((m) => templateInfo(m, releases.get(m.stack) ?? null)) });
      return;
    }
    for (const m of shown) {
      log(describe(m));
      const versions = releases.get(m.stack);
      if (versions) log(`  releases: ${versions.slice(0, 5).join(', ') || 'none yet (main branch)'}`);
      log('');
    }
    return;
  }
  if (command === 'mcp') {
    // The tool as an MCP server over stdio: standard output belongs to the protocol from here on.
    await serveMcp({ source: source ? resolve(source) : null, repo, ref: o.ref, version: CLI_VERSION });
    return;
  }
  if (command === 'recommend') {
    // The templates ranked for what the app needs. What a need means is data (needs.json).
    const asked = [...list(o.needs), ...positionals.slice(1).flatMap((p) => list(p))];
    const manifests = source ? localStacks(resolve(source)) : await remoteStacks(repo, o.ref ?? 'main');
    const answer = recommend(manifests, asked);
    if (json) {
      emit({ ...answer });
      return;
    }
    if (!asked.length) {
      log(`Say what the app needs, e.g. ${dim('npx create-bodyshell recommend --needs desktop,agent-ui,rust')}. The needs:`);
      for (const n of answer.vocabulary) log(`  ${n.id.padEnd(12)} ${n.label}${n.aliases.length ? dim(` (or ${n.aliases.join(', ')})`) : ''}`);
      return;
    }
    log(`Needs: ${answer.needs.map((n) => n.id).join(', ')}\n`);
    for (const r of answer.ranking) {
      log(`${String(r.rank).padStart(2)}. ${bold(r.stack.padEnd(10))} ${r.score}/${answer.needs.length}  ${r.command}`);
      log(`    ${dim(r.reason)}`);
    }
    if (!answer.ranking.length) log('No template meets any of these needs.');
    if (answer.uncovered.length) log(`\nNo template meets: ${answer.uncovered.join(', ')}.`);
    return;
  }
  if (command === 'check') {
    // For template authors: generate every profile of every template and look for mistakes.
    const ok = checkTemplates(resolve(source ?? '.'), log, o.stack, o.out ? resolve(o.out) : undefined);
    process.exit(ok ? 0 : 1);
  }
  if (command === 'registry') {
    // For template authors and CI: writes (or with --check, compares) the shadcn, shadcn-vue and shadcn-svelte registries.
    const root = resolve(source ?? '.');
    await loadApiParser();
    const ok = buildRegistries({ repoRoot: root, outDir: resolve(o.out ?? join(root, 'registry')), stack: o.stack, check: o.check === true, log });
    process.exit(ok ? 0 : 1);
  }
  if (command === 'tokens') {
    // For template authors and CI: writes (or with --check, compares) each template's tokens.json and docs/tokens.md.
    const ok = buildTokens({ repoRoot: resolve(source ?? '.'), stack: o.stack, check: o.check === true, log });
    process.exit(ok ? 0 : 1);
  }
  if (command === 'docs') {
    // For template authors and CI: writes (or with --check, compares) the root README's table of stacks.
    const ok = buildDocs({ repoRoot: resolve(source ?? '.'), check: o.check === true, log });
    process.exit(ok ? 0 : 1);
  }
  if (command === 'show') {
    // A component's page, from the registry's docs/ at the template's version; for a template without a
    // registry, what its catalog says.
    const query = positionals[1];
    if (!query) fail('E_USAGE', 'Name the component to show, e.g. "npx create-bodyshell show code-block --stack react"');
    let stack = o.stack;
    let version = o.version;
    let ref = o.ref;
    if (!stack && existsSync(join(process.cwd(), RECORD_FILE))) {
      // In a project made by create-bodyshell: its template, at its version.
      const record = readRecord(process.cwd(), 'show');
      stack = record.template;
      if (!version && !ref) {
        if (record.version) version = record.version;
        else ref = record.ref;
      }
    }
    if (!stack) fail('E_USAGE', 'Name the stack, e.g. "--stack react", or run "show" in a project made by create-bodyshell');
    const tpl = source ? localSource(resolve(source), stack) : await remoteSource(repo, stack, { version, ref, withRegistry: true, log: () => {} });
    try {
      const catalog = loadCatalog(tpl.manifest, tpl.dir);
      const c = catalog.find(query);
      if (!c) {
        const near = catalog.suggest(query);
        fail('E_UNKNOWN_COMPONENT', `No component "${query}" in the ${stack} template${near.length ? ` (did you mean ${near.join(', ')}?)` : ''}`, {
          hint: `"npx create-bodyshell list --stack ${stack} --components" lists them.`,
          details: { component: query, suggestions: near },
        });
      }
      const modules = modulesOf(tpl.manifest, catalog, c.name);
      const itemPath = tpl.registryDir ? join(tpl.registryDir, `${c.name}.json`) : null;
      const pagePath = tpl.registryDir ? join(tpl.registryDir, 'docs', `${c.name}.md`) : null;
      const item = itemPath && existsSync(itemPath) ? (JSON.parse(readFileSync(itemPath, 'utf8')) as { meta?: { api?: unknown; examples?: unknown[] } }) : null;
      if (json) {
        emit({
          stack,
          name: c.name,
          title: c.title,
          description: c.description,
          aliases: c.aliases,
          modules,
          requires: c.requires,
          files: c.files,
          npm: c.npm,
          api: item?.meta?.api ?? null,
          examples: item?.meta?.examples ?? [],
        });
      } else if (pagePath && existsSync(pagePath)) {
        process.stdout.write(readFileSync(pagePath, 'utf8'));
      } else {
        log(`${bold(c.title)}  ${dim(`[${modules.length ? modules.join(', ') : 'core'}]`)}`);
        log(c.description || '(no description)');
        if (c.aliases.length) log(`  also      ${c.aliases.join(', ')}`);
        log(`  files     ${c.files.join(', ')}`);
        if (c.requires.length) log(`  uses      ${c.requires.join(', ')}`);
        if (c.npm.length) log(`  packages  ${c.npm.join(', ')}`);
        log(dim(`No API page for the ${stack} template: its README describes its components.`));
      }
    } finally {
      tpl.dispose();
    }
    return;
  }
  if (command === 'add') {
    const names = positionals.slice(1).flatMap((p) => list(p));
    if (!names.length) fail('E_USAGE', 'Name the modules or components to add, e.g. "npx create-bodyshell add usage code-block"');
    const dryRun = o['dry-run'] === true;
    const projectDir = process.cwd();
    // A project not made by create-bodyshell takes native registry items: by file, by address, or by name from a registry.
    // A package.json alone does not say so (a web project takes its components with shadcn): the registry must be named.
    const node = existsSync(join(projectDir, 'package.json')) && (o.registry !== undefined || o.stack !== undefined);
    if (!existsSync(join(projectDir, RECORD_FILE)) && (names.some(isItemReference) || node || existsSync(join(projectDir, 'Cargo.toml')) || existsSync(join(projectDir, 'pyproject.toml')) || existsSync(join(projectDir, 'pubspec.yaml')) || existsSync(join(projectDir, GO_MOD)) || existsSync(join(projectDir, CMAKE_LISTS)) || csprojIn(projectDir) !== null)) {
      const registry = nativeRegistryOf({ projectDir, registry: o.registry, stack: o.stack, source, repo, ref: o.ref, version: o.version });
      const done = await addNativeItems({ projectDir, refs: names, registry, log, dryRun });
      if (json) {
        emit({
          ...(dryRun ? { dryRun: true } : {}),
          added: { modules: [], components: done.components, brought: done.brought },
          present: done.present,
          files: done.files,
          reinstall: done.npm.length > 0,
          native: { toolkit: done.toolkit, crates: done.crates, ...(done.pip.length ? { pip: done.pip } : {}), ...(done.nuget.length ? { nuget: done.nuget } : {}), ...(done.go.length ? { go: done.go } : {}), ...(done.npm.length ? { npm: done.npm } : {}), texts: done.texts },
          ...(dryRun ? { conflicts: done.conflicts } : {}),
        });
      }
      return;
    }
    // In a project made by create-bodyshell, an item of its template is added by its name.
    if (names.some(isItemReference)) {
      const record = readRecord(projectDir, 'add');
      for (const [i, n] of names.entries()) {
        if (!isItemReference(n)) continue;
        const item = await readItemReference(n, projectDir);
        if (item.meta?.template !== record.template) {
          fail('E_USAGE', `${n} is an item of the ${item.meta?.template ?? 'unknown'} template; this project is made from ${record.template}`, {
            hint: `A project made by create-bodyshell takes the components of its own template: "npx create-bodyshell list --stack ${record.template} --components".`,
          });
        }
        names[i] = item.name;
      }
    }
    const done = await addToProject({ projectDir, names, source: source ? resolve(source) : undefined, repo, log, dryRun });
    if (json) {
      emit({
        ...(dryRun ? { dryRun: true } : {}),
        added: { modules: done.modules, components: done.components, brought: done.brought },
        present: done.present,
        files: done.files,
        reinstall: done.reinstall,
        ...(done.preview ?? {}),
      });
    }
    return;
  }
  if (command === 'verify') {
    // The project's checks, as bodyshell.json records them; for a project made before they were, from
    // its template's manifest at the project's version.
    const record = readRecord(process.cwd(), 'verify');
    let commands = record.verify;
    if (!commands) {
      if (!source && record.ref === 'local') {
        fail('E_USAGE', 'This project was made from a local checkout: give it with --source <repository>', {
          hint: 'Run "npx create-bodyshell verify --source <path to the repository>".',
        });
      }
      const tpl = source
        ? localSource(resolve(source), record.template)
        : await remoteSource(record.repository ?? repo, record.template, record.version ? { version: record.version } : { ref: record.commit ?? record.ref });
      try {
        commands = applicable(tpl.manifest.verify, record.modules).map((c) => fill(c, record.names ?? deriveNames(record.name)));
      } finally {
        tpl.dispose();
      }
    }
    const result = runVerify(process.cwd(), commands, { capture: json, log });
    if (json) {
      if (result.ok) emit({ steps: result.steps });
      else {
        const failed = result.steps.filter((s) => !s.ok).map((s) => s.command);
        const error = new BodyshellError('E_CHECK_FAILED', `${failed.length} of ${result.steps.length} checks failed: ${failed.join(', ')}`, { details: { failed } });
        process.stdout.write(`${JSON.stringify({ ok: false, steps: result.steps, error: error.toJSON() }, null, 2)}\n`);
      }
    } else if (!result.steps.length) {
      log(`The ${record.template} template lists no checks.`);
    } else {
      log('');
      for (const s of result.steps) log(`${s.ok ? green('✔') : red('✗')} ${s.command} ${dim(`(${s.seconds} s${s.ok ? '' : `, exit ${s.exitCode ?? 'none'}`})`)}`);
    }
    process.exit(result.ok ? 0 : 1);
  }
  if (command === 'new') {
    // A page or a component in a React or Vue project, shaped as the template's own.
    const kind = positionals[1];
    const name = positionals[2];
    if ((kind !== 'page' && kind !== 'component') || !name) {
      fail('E_USAGE', 'Say what to make and its name, e.g. "npx create-bodyshell new page reports" or "new component status-note"');
    }
    if (positionals.length > 3) fail('E_USAGE', `Unexpected argument "${positionals[3]}"`);
    if (kind === 'component' && o.icon) fail('E_USAGE', '--icon is for a page: a component has no place in the navigation');
    const record = readRecord(process.cwd(), 'new');
    const made = scaffold(process.cwd(), record.template, { kind, name, title: o.title, titleFr: o['title-fr'], description: o.description, icon: o.icon });
    if (json) emit({ kind, ...made });
    else {
      for (const f of made.files) log(`${green('✔')} ${f}`);
      for (const note of made.notes) log(`${dim('·')} ${note}`);
      log(`\nThen check the project with ${dim('npx create-bodyshell verify')}.`);
    }
    return;
  }
  if (positionals.length > 1) fail('E_USAGE', `Unexpected argument "${positionals[1]}"`);

  log(`${bold('create-bodyshell')} ${dim(CLI_VERSION)}`);

  // 1. Folder
  let folder = positionals[0];
  if (!folder) {
    if (!interactive) fail('E_USAGE', 'Name the folder to create, e.g. "npx create-bodyshell my-app --stack vue"');
    folder = await ask('Project folder', 'my-app');
  }
  const targetDir = resolve(folder);
  if (!isEmptyDir(targetDir)) fail('E_NOT_EMPTY', `${targetDir} exists and is not empty`, { details: { folder: targetDir } });

  // 2. Stack
  let stack = o.stack;
  if (!stack) {
    if (!interactive) {
      // The templates' names come from the templates, so that a new one needs no change here.
      const stacks = source ? localStacks(resolve(source)).map((s) => s.stack) : [];
      fail('E_USAGE', 'Choose a stack with --stack', {
        hint: stacks.length ? `One of: ${stacks.join(', ')}.` : '"npx create-bodyshell list" shows the templates, and "recommend --needs <needs>" ranks them for an app.',
        details: stacks.length ? { stacks } : undefined,
      });
    }
    log(dim('Looking up the templates…'));
    const manifests = source ? localStacks(resolve(source)) : await remoteStacks(repo);
    stack = await choose(
      'Which stack?',
      manifests.map((m) => ({ value: m.stack, label: `${m.stack.padEnd(9)} ${m.title}`, hint: m.description })),
    );
  }

  // 3. Template
  let tpl: TemplateSource;
  if (source) {
    tpl = localSource(resolve(source), stack);
  } else {
    log(dim(`Downloading the ${stack} template from ${repo}…`));
    tpl = await remoteSource(repo, stack, { version: o.version, ref: o.ref, log });
  }
  const m = tpl.manifest;

  try {
    // 4. Profile and modules
    let profile = o.profile;
    if (!profile) {
      profile = interactive
        ? await choose(
            'Which profile?',
            Object.entries(m.profiles).map(([value, p]) => ({ value, label: `${value.padEnd(9)} ${p.title}`, hint: p.description })),
            m.defaultProfile,
          )
        : m.defaultProfile;
    }
    let add = list(o.with);
    const remove = list(o.without);
    if (o.demo && m.modules.gallery) add.push('gallery');
    if (interactive && !o.with && !o.without && !o.demo) {
      const base = resolveModules(m, profile).modules;
      const extras = Object.keys(m.modules).filter((n) => !base.includes(n));
      if (extras.length) {
        log(`\nThe ${profile} profile has: ${base.join(', ')}`);
        const answer = await ask(`Extra modules (${extras.join(', ')}), comma separated`, 'none');
        if (answer !== 'none') add = [...add, ...list(answer)];
      }
    }
    const selection = resolveModules(m, profile, add, remove);

    // 5. Names
    const names = deriveNames(basename(targetDir), { name: o.name, id: o.id });

    log('');
    log(`  template  ${m.stack} ${dim(tpl.version ? `v${tpl.version}` : tpl.ref)}`);
    log(`  profile   ${selection.profile}`);
    log(`  modules   ${selection.modules.join(', ')}`);
    log(`  app       ${names.name} ${dim(`(${names.slug}, ${names.id})`)}`);
    log(`  folder    ${targetDir}`);
    const needs = applicable(m.requirements, selection.modules);
    if (needs.length) log(`  needs     ${needs.join('; ')}`);
    log('');

    // --dry-run: the same generation in a folder of its own, read and then deleted.
    const dryRun = o['dry-run'] === true;
    const out = dryRun ? mkdtempSync(join(tmpdir(), 'create-bodyshell-preview-')) : targetDir;
    let result;
    try {
      result = generate({
        manifest: m,
        templateDir: tpl.dir,
        targetDir: out,
        modules: selection.modules,
        profile: selection.profile,
        names,
        origin: { version: tpl.version, ref: tpl.ref, commit: tpl.commit, repo: source ? null : repo },
        cliVersion: CLI_VERSION,
      });
      if (dryRun) {
        const pkg = join(out, 'package.json');
        const deps = existsSync(pkg) ? (JSON.parse(readFileSync(pkg, 'utf8')) as Record<string, Record<string, string> | undefined>) : {};
        const packages = ['dependencies', 'devDependencies', 'optionalDependencies'].flatMap((k) => Object.keys(deps[k] ?? {})).sort();
        const steps = [...(m.install ? [m.install.command] : []), ...applicable(m.next, selection.modules).map((step) => fill(step, names))];
        log(`${result.files} files would be written and ${result.removed} left out; nothing was written.`);
        if (json) {
          emit({
            dryRun: true,
            folder: targetDir,
            template: { stack: m.stack, version: tpl.version, ref: tpl.ref, commit: tpl.commit, repository: source ? null : repo },
            profile: selection.profile,
            modules: selection.modules,
            why: whyKept(m, selection.profile, add, selection.modules),
            names,
            files: { written: result.files, leftOut: result.removed },
            paths: result.paths,
            leftOut: result.leftOut,
            packages,
            git: 'none',
            install: { command: m.install?.command ?? null, ran: false, ok: null },
            requirements: needs,
            next: steps,
            verify: applicable(m.verify, selection.modules).map((c) => fill(c, names)),
          });
        }
        return;
      }
    } finally {
      if (dryRun) rmSync(out, { recursive: true, force: true });
    }
    log(`${green('✔')} ${result.files} files written, ${result.removed} left out`);

    // 6. Git
    let git: 'committed' | 'initialized' | 'none' = 'none';
    if (!o['no-git'] && hasCommand('git')) {
      try {
        execSync('git init -q -b main', { cwd: targetDir, stdio: 'ignore' });
        execSync('git add -A', { cwd: targetDir, stdio: 'ignore' });
        execSync(`git commit -q -m "Start from the Bodyshell ${m.stack} template (${selection.profile} profile)"`, { cwd: targetDir, stdio: 'ignore' });
        git = 'committed';
        log(`${green('✔')} git repository with a first commit`);
      } catch {
        if (existsSync(join(targetDir, '.git'))) {
          git = 'initialized';
          log(`${dim('·')} git repository created; the first commit needs "git config user.name" and "user.email"`);
        }
      }
    }

    // 7. Install
    let install = o.install === true;
    if (!install && !o['no-install'] && interactive && m.install) {
      install = await confirm(`Run "${m.install.command}" now?`, false);
    }
    let installed: boolean | null = null;
    if (install && m.install) {
      log(dim(`$ ${m.install.command}`));
      // With --json, the installer's output goes to standard error, which keeps standard output to the answer.
      const r = spawnSync(m.install.command, { cwd: targetDir, stdio: json ? ['ignore', 2, 2] : 'inherit', shell: true });
      installed = r.status === 0;
      if (!installed) log(`${red('!')} "${m.install.command}" failed; run it again in ${folder}`);
    }

    const next = [...(m.install && installed !== true ? [m.install.command] : []), ...applicable(m.next, selection.modules).map((step) => fill(step, names))];
    const checks = applicable(m.verify, selection.modules).map((c) => fill(c, names));
    log(`\n${bold('Next')}`);
    log(`  cd ${folder}`);
    for (const step of next) log(`  ${step}`);
    if (checks.length) log(`\n${bold('Check it')} after a change with ${dim('npx create-bodyshell verify')} (${checks.join(', ')})`);
    log('');
    if (json) {
      emit({
        folder: targetDir,
        template: { stack: m.stack, version: tpl.version, ref: tpl.ref, commit: tpl.commit, repository: source ? null : repo },
        profile: selection.profile,
        modules: selection.modules,
        names,
        files: { written: result.files, leftOut: result.removed },
        git,
        install: { command: m.install?.command ?? null, ran: installed !== null, ok: installed },
        requirements: needs,
        next,
        verify: checks,
      });
    }
  } finally {
    tpl.dispose();
  }
}

main().catch(report);
