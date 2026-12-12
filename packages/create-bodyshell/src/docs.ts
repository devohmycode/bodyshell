// For template authors and CI: the parts of the documentation written from the manifests, the component catalogs,
// needs.json and the error codes, so that nobody writes them twice. Each part sits between two marker lines,
// `<!-- create-bodyshell docs: <name> -->` and `<!-- /create-bodyshell docs: <name> -->`; `--check` compares instead
// of writing.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadCatalog, modulesOf } from './components.js';
import { DEFAULT_HINTS, ERROR_CODES, ERROR_WHEN } from './errors.js';
import { resolveModules, type Conditional, type Manifest } from './manifest.js';
import { loadNeeds } from './recommend.js';
import { localStacks } from './source.js';

const PLATFORM = { web: 'web', windows: 'Windows', macos: 'macOS', linux: 'Linux' } as const;
const RENDERING = { browser: 'browser', webview: "the system's web view", native: 'native', terminal: 'terminal' } as const;
const SHELL = { tauri: 'Tauri', electron: 'Electron' } as const;

/** A table cell: one line, no pipe that would end it. */
const cell = (text: string) => text.replace(/\s*\n\s*/g, ' ').replace(/\|/g, '\\|');

/**
 * Whether components come one by one, and which other projects the registry publishes them for: a shadcn registry,
 * any project of that CLI; a native one (Bodyshell's format), any project of the template's toolkit.
 */
function singles(m: Manifest): string {
  if (!m.components) return 'no';
  const registry = m.components.registry?.format;
  if (!registry) return 'yes';
  return registry === 'native' ? 'yes, and in any project of its toolkit' : `yes, and in any ${registry} project`;
}

/** The web templates, the desktop ones, then the terminal ones, each group in alphabetical order. */
function ordered(manifests: Manifest[]): Manifest[] {
  const group = (m: Manifest) => (m.facets?.platforms.includes('web') ? 0 : m.facets?.rendering.includes('terminal') ? 2 : 1);
  return [...manifests].sort((a, b) => group(a) - group(b) || a.stack.localeCompare(b.stack));
}

/** The table of stacks, from the facets. */
export function stacksTable(manifests: Manifest[]): string {
  const rows = ordered(manifests).map((m) => {
    const f = m.facets;
    const cells = f
      ? [
          f.platforms.map((p) => PLATFORM[p]).join(', '),
          f.languages.join(', '),
          f.rendering.map((r) => RENDERING[r]).join(', '),
          f.desktopShell ? SHELL[f.desktopShell] : '—',
          singles(m),
          f.maturity,
        ]
      : ['?', '?', '?', '?', singles(m), '?'];
    return `| \`${m.stack}\` | ${cells.join(' | ')} |`;
  });
  return [
    '| Stack | Runs on | Code | Drawn by | Desktop shell | Components one by one | Maturity |',
    '| --- | --- | --- | --- | --- | --- | --- |',
    ...rows,
  ].join('\n');
}

/** What speaks for and against each stack. */
function prosAndCons(manifests: Manifest[]): string {
  return ordered(manifests)
    .filter((m) => m.facets)
    .map((m) => `- \`${m.stack}\`. For: ${m.facets!.pros.join(' ')} Against: ${m.facets!.cons.join(' ')}`)
    .join('\n');
}

/** The needs `recommend` understands (needs.json). */
function needsTable(): string {
  const rows = loadNeeds().map((n) => `| \`${n.id}\` | ${cell(n.label)} | ${(n.aliases ?? []).map((a) => `\`${a}\``).join(', ') || '—'} |`);
  return ['| Need | A template that meets it | Other words |', '| --- | --- | --- |', ...rows].join('\n');
}

const conditional = (items: Conditional[] | undefined) =>
  (items ?? []).map((c) => (typeof c === 'string' ? c : `${c.text} (with ${c.when})`)).join('; ') || '—';

/** Each template's profiles and the modules each keeps. */
function profilesTable(manifests: Manifest[]): string {
  const rows = ordered(manifests).flatMap((m) =>
    Object.keys(m.profiles).map((p) => `| \`${m.stack}\` | \`${p}\`${p === m.defaultProfile ? ' (default)' : ''} | ${resolveModules(m, p).modules.join(', ')} |`),
  );
  return ['| Stack | Profile | Modules it keeps |', '| --- | --- | --- |', ...rows].join('\n');
}

/** What each template needs on the machine, installs with, and checks with. */
function commandsTable(manifests: Manifest[]): string {
  const rows = ordered(manifests).map(
    (m) => `| \`${m.stack}\` | ${cell(conditional(m.requirements))} | ${m.install ? `\`${m.install.command}\`` : '—'} | ${cell(conditional(m.verify))} |`,
  );
  return ['| Stack | Needs on the machine | Install | `verify` runs |', '| --- | --- | --- | --- |', ...rows].join('\n');
}

/** The components of each template that come one by one, with their modules and what they are. */
function componentsTables(repoRoot: string, manifests: Manifest[]): string {
  const parts: string[] = [];
  for (const m of ordered(manifests)) {
    if (!m.components) continue;
    const catalog = loadCatalog(m, join(repoRoot, 'templates', m.stack));
    if (!catalog.size) continue;
    const rows = [...catalog.components.values()].map((c) => {
      const mods = modulesOf(m, catalog, c.name);
      return `| \`${c.name}\` | ${mods.length ? mods.join(', ') : 'core'} | ${cell(c.description || c.title)} |`;
    });
    parts.push([`### ${m.stack}`, '', '| Component | Module | What it is |', '| --- | --- | --- |', ...rows].join('\n'));
  }
  return parts.join('\n\n');
}

/** The error codes, when they happen, and what to do. */
function errorsTable(): string {
  const rows = ERROR_CODES.map((c) => `| \`${c}\` | ${cell(ERROR_WHEN[c])} | ${cell(DEFAULT_HINTS[c])} |`);
  return ['| Code | When | What to do |', '| --- | --- | --- |', ...rows].join('\n');
}

interface Target {
  file: string;
  /** Whether the file must be there (the root README); the others are written where they are. */
  required: boolean;
  blocks: Record<string, () => string>;
}

const START = (name: string) => `<!-- create-bodyshell docs: ${name} -->`;
const END = (name: string) => `<!-- /create-bodyshell docs: ${name} -->`;

/** Writes the generated parts of the documentation, or with `check` says whether they are up to date. */
export function buildDocs(o: { repoRoot: string; check: boolean; log: (msg: string) => void }): boolean {
  const manifests = localStacks(o.repoRoot);
  const skill = 'skills/bodyshell/references';
  const targets: Target[] = [
    { file: 'README.md', required: true, blocks: { stacks: () => stacksTable(manifests) } },
    { file: 'packages/create-bodyshell/README.md', required: false, blocks: { errors: errorsTable } },
    {
      file: `${skill}/choose-stack.md`,
      required: false,
      blocks: { needs: needsTable, stacks: () => stacksTable(manifests), 'pros-and-cons': () => prosAndCons(manifests) },
    },
    { file: `${skill}/create.md`, required: false, blocks: { profiles: () => profilesTable(manifests), commands: () => commandsTable(manifests) } },
    { file: `${skill}/components.md`, required: false, blocks: { components: () => componentsTables(o.repoRoot, manifests) } },
    { file: `${skill}/troubleshooting.md`, required: false, blocks: { errors: errorsTable } },
  ];
  let ok = true;
  for (const t of targets) {
    const path = join(o.repoRoot, t.file);
    if (!existsSync(path)) {
      if (t.required) {
        o.log(`  ✗ no ${t.file} under ${o.repoRoot}`);
        ok = false;
      }
      continue;
    }
    const text = readFileSync(path, 'utf8');
    const eol = text.includes('\r\n') ? '\r\n' : '\n';
    let next = text;
    const missing: string[] = [];
    for (const [name, render] of Object.entries(t.blocks)) {
      const start = next.indexOf(START(name));
      const end = next.indexOf(END(name));
      if (start < 0 || end < start) {
        missing.push(name);
        continue;
      }
      const body = render().split('\n').join(eol);
      next = `${next.slice(0, start + START(name).length)}${eol}${body}${eol}${next.slice(end)}`;
    }
    if (missing.length) {
      const what = missing.map((n) => (n === 'stacks' && t.file === 'README.md' ? 'no table of stacks' : `no "${n}" part`)).join(', ');
      o.log(`  ✗ ${t.file}: ${what}; put the lines "${START(missing[0]!)}" and "${END(missing[0]!)}" where it goes`);
      ok = false;
      continue;
    }
    if (next === text) o.log(`  ✓ ${t.file}: matches the manifests`);
    else if (o.check) {
      o.log(`  ✗ ${t.file}: out of date`);
      o.log('    Run "node dist/cli.js docs --source ../.." in packages/create-bodyshell and commit the result.');
      ok = false;
    } else {
      writeFileSync(path, next);
      o.log(`  ✓ ${t.file}: written from the manifests`);
    }
  }
  return ok;
}
