// `create-bodyshell new page` and `new component` in projects made from the React and Vue templates: the files
// they write, where they put the texts, the route, the link and the gallery entry, and what they refuse. The
// projects' own checks (types, build, texts) need their dependencies: CI runs them with
// `create-bodyshell verify` after these commands.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse } from '@babel/parser';

const here = fileURLToPath(new URL('.', import.meta.url));
const repo = join(here, '..', '..', '..');
const cli = join(here, '..', 'dist', 'cli.js');

const run = (args, cwd) => spawnSync(process.execPath, [cli, ...args], { cwd, encoding: 'utf8' });

/** A project made from a template of this repository, in a folder of its own. */
function project(stack, profile) {
  const dir = join(mkdtempSync(join(tmpdir(), `ca-new-${stack}-`)), 'app');
  const r = run([dir, '--stack', stack, '--profile', profile, '--source', repo, '--yes', '--no-git'], repo);
  assert.equal(r.status, 0, r.stderr);
  return dir;
}

const dispose = (dir) => rmSync(dirname(dir), { recursive: true, force: true });
const read = (dir, file) => readFileSync(join(dir, file), 'utf8');

/** Parses a TypeScript file (with JSX for .tsx), or the script of a .vue file: a slip in what was written fails here. */
function parses(dir, file) {
  let code = read(dir, file);
  if (file.endsWith('.vue')) code = /<script[^>]*>([\s\S]*?)<\/script>/.exec(code)[1];
  assert.doesNotThrow(() => parse(code, { sourceType: 'module', plugins: file.endsWith('.tsx') ? ['typescript', 'jsx'] : ['typescript'] }), file);
}

function json(r) {
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
}

test('new page and new component in a React project: the files, their texts, the route, the link and the gallery', () => {
  const dir = project('react', 'full');
  try {
    let out = json(run(['new', 'page', 'time-sheets', '--title', 'Time sheets', '--title-fr', 'Feuilles de temps', '--description', 'The hours of the week, by project', '--icon', 'Clock', '--json'], dir));
    assert.deepEqual(out.files, ['src/pages/TimeSheetsPage.tsx (new)', 'src/router.ts', 'src/Sidebar.tsx', 'src/i18n/en.ts', 'src/i18n/fr.ts']);
    assert.deepEqual(out.notes, []);
    const page = read(dir, 'src/pages/TimeSheetsPage.tsx');
    assert.match(page, /^\/\/ The hours of the week, by project\.\n/);
    assert.match(page, /export function TimeSheetsPage\(\)/);
    assert.match(page, /\{t\.pages\.timeSheets\}[\s\S]*\{t\.timeSheets\.intro\}/);
    const router = read(dir, 'src/router.ts');
    assert.match(router, /import \{ HomePage \} from "\.\/pages\/HomePage\.tsx";\nimport \{ TimeSheetsPage \} from "\.\/pages\/TimeSheetsPage\.tsx";/);
    assert.match(router, /path: "\/time-sheets", component: TimeSheetsPage \}\),\n {2}\/\/ New pages above/);
    const sidebar = read(dir, 'src/Sidebar.tsx');
    assert.match(sidebar, /^ {2}ClockIcon,\n {2}FolderIcon,$/m, 'the icon joins the import from lucide-react, in order');
    assert.match(sidebar, /\{ to: "\/time-sheets", page: "timeSheets", icon: ClockIcon \},\n {2}\/\/ New pages above/);
    assert.match(read(dir, 'src/i18n/en.ts'), /timeSheets: "Time sheets",[\s\S]*\n {2}timeSheets: \{\n {4}intro: "This page is ready for its content\.",\n {2}\},/);
    assert.match(read(dir, 'src/i18n/fr.ts'), /timeSheets: "Feuilles de temps",[\s\S]*intro: "Cette page attend son contenu\.",/);

    out = json(run(['new', 'component', 'status-note', '--title', 'Status note', '--title-fr', "Note d'état", '--json'], dir));
    assert.deepEqual(out.files, ['src/components/ui/status-note.tsx (new)', 'src/i18n/en.ts', 'src/i18n/fr.ts', 'src/pages/ComponentsPage.tsx']);
    assert.match(out.notes.join('\n'), /Say what the component shows and is for in the comment that opens src\/components\/ui\/status-note\.tsx/);
    const component = read(dir, 'src/components/ui/status-note.tsx');
    assert.match(component, /^\/\/ Status note: say here what it shows and what it is for\.\n/);
    assert.match(component, /readonly labels: \{ readonly title: string \};[\s\S]*export \{ StatusNote \};/);
    assert.match(read(dir, 'src/i18n/fr.ts'), /\n {4}statusNote: \{\n {6}title: "Note d’état",\n {4}\},\n {4}\/\/ New components' texts above/);
    const gallery = read(dir, 'src/pages/ComponentsPage.tsx');
    assert.match(gallery, /import \{ Spinner \} from "\.\.\/components\/ui\/spinner\.tsx";\nimport \{ StatusNote \} from "\.\.\/components\/ui\/status-note\.tsx";/);
    assert.match(gallery, /<Section title="Status note">\n\s+<Row>\n\s+<StatusNote labels=\{t\.ui\.statusNote\} \/>/);
    for (const f of ['src/pages/TimeSheetsPage.tsx', 'src/router.ts', 'src/Sidebar.tsx', 'src/i18n/en.ts', 'src/i18n/fr.ts', 'src/components/ui/status-note.tsx', 'src/pages/ComponentsPage.tsx']) parses(dir, f);

    // The same page again, a name that is none, a title a string cannot hold: refused, nothing written.
    const before = ['src/router.ts', 'src/Sidebar.tsx', 'src/i18n/en.ts'].map((f) => read(dir, f));
    for (const [args, error] of [
      [['new', 'page', 'time-sheets'], /src\/router\.ts already has a page at \/time-sheets/],
      [['new', 'page', 'settings'], /already has a page at \/settings/],
      [['new', 'page', '9-lives'], /"9-lives" is not a name/],
      [['new', 'component', 'quote', '--title', 'A "quoted" one'], /cannot hold double quotes/],
      [['new', 'component', 'status-note'], /src\/i18n\/en\.ts already has texts named "statusNote" in ui/],
      [['new', 'component', 'badge-row', '--icon', 'Clock'], /--icon is for a page/],
      [['new', 'widget', 'x'], /Say what to make/],
    ]) {
      const r = run(args, dir);
      assert.notEqual(r.status, 0, args.join(' '));
      assert.match(r.stderr, error);
    }
    assert.deepEqual(['src/router.ts', 'src/Sidebar.tsx', 'src/i18n/en.ts'].map((f) => read(dir, f)), before);
    assert.ok(!existsSync(join(dir, 'src/components/ui/quote.tsx')));
  } finally {
    dispose(dir);
  }
});

test('new page and new component in a Vue project: the files, their texts, the route, the link and the gallery', () => {
  const dir = project('vue', 'full');
  try {
    let out = json(run(['new', 'page', 'reports', '--title', 'Reports', '--title-fr', 'Rapports', '--icon', 'ChartBar', '--json'], dir));
    assert.deepEqual(out.files, [
      'src/pages/ReportsPage.vue (new)',
      'src/appearance/types.ts',
      'src/appearance/defaults.ts',
      'src/router.ts',
      'src/layouts/NavRail.vue',
      'src/i18n/en.ts',
      'src/i18n/fr.ts',
    ]);
    assert.match(out.notes.join('\n'), /Say what the page is for in the comment that opens src\/pages\/ReportsPage\.vue/);
    const page = read(dir, 'src/pages/ReportsPage.vue');
    assert.match(page, /^<script setup lang="ts">\n\/\/ The reports page: say here what it is for\.\n/);
    assert.match(page, /\{\{ t\('pages\.reports'\) \}\}[\s\S]*\{\{ t\('reports\.intro'\) \}\}/);
    assert.match(read(dir, 'src/appearance/types.ts'), /\| 'reports'\n {2}\/\/ New pages above/);
    assert.match(read(dir, 'src/appearance/defaults.ts'), /'reports',\n {2}\/\/ New pages above/);
    assert.match(read(dir, 'src/router.ts'), /\{\n {6}path: '\/reports',\n {6}name: 'reports',\n {6}component: \(\) => import\('@\/pages\/ReportsPage\.vue'\),\n {6}meta: \{ page: 'reports' \},\n {4}\},\n {4}\/\/ New pages above/);
    const rail = read(dir, 'src/layouts/NavRail.vue');
    assert.match(rail, /^import \{\n {2}ChartBar,\n {2}Folder,$/m, 'the icon joins the import from @lucide/vue, in order');
    assert.match(rail, /\{ name: 'reports', icon: ChartBar \},\n {2}\/\/ New pages above/);
    assert.match(read(dir, 'src/i18n/en.ts'), /reports: 'Reports',[\s\S]*\n {2}reports: \{\n {4}intro: 'This page is ready for its content\.',\n {2}\},/);
    assert.match(read(dir, 'src/i18n/fr.ts'), /reports: 'Rapports',[\s\S]*intro: 'Cette page attend son contenu\.',/);

    // An icon whose name the file already gives to something else is imported under another name.
    out = json(run(['new', 'page', 'parts', '--icon', 'Component', '--json'], dir));
    assert.match(out.notes.join('\n'), /The French text is the English one: translate "Parts"/);
    assert.match(read(dir, 'src/layouts/NavRail.vue'), /^ {2}Component as PartsPageIcon,$/m);
    assert.match(read(dir, 'src/layouts/NavRail.vue'), /\{ name: 'parts', icon: PartsPageIcon \},/);

    out = json(run(['new', 'component', 'status-note', '--title', 'Status note', '--title-fr', "Note d'état", '--description', 'A short note on the state of a task', '--json'], dir));
    assert.deepEqual(out.files, ['src/components/ui/StatusNote.vue (new)', 'src/i18n/en.ts', 'src/i18n/fr.ts', 'src/pages/ComponentsPage.vue']);
    assert.deepEqual(out.notes, []);
    assert.match(read(dir, 'src/components/ui/StatusNote.vue'), /^<script setup lang="ts">\n\/\/ A short note on the state of a task\.\n[\s\S]*\{\{ title \?\? t\('statusNote\.title'\) \}\}/);
    assert.match(read(dir, 'src/i18n/fr.ts'), /\n {2}statusNote: \{\n {4}title: 'Note d’état',\n {2}\},\n {2}\/\/ New pages' and components' texts above/);
    const gallery = read(dir, 'src/pages/ComponentsPage.vue');
    assert.match(gallery, /import AppTabs from '@\/components\/ui\/AppTabs\.vue'\nimport StatusNote from '@\/components\/ui\/StatusNote\.vue'/);
    assert.match(gallery, /import GalleryOverlays from '\.\/gallery\/GalleryOverlays\.vue'\nimport GallerySection from '\.\/gallery\/GallerySection\.vue'/);
    assert.match(gallery, /<GalleryControls \/>\n\s+<MotionComparison \/>\n\s+<GallerySection title="Status note" files="StatusNote">\n\s+<StatusNote \/>\n\s+<\/GallerySection>/);
    for (const f of ['src/pages/ReportsPage.vue', 'src/appearance/types.ts', 'src/appearance/defaults.ts', 'src/router.ts', 'src/layouts/NavRail.vue', 'src/i18n/en.ts', 'src/i18n/fr.ts', 'src/components/ui/StatusNote.vue', 'src/pages/ComponentsPage.vue']) {
      parses(dir, f);
    }

    // What vue-i18n would read as its own syntax, and a section of texts the app already has.
    for (const [args, error] of [
      [['new', 'component', 'mail-box', '--title', 'Mail @ home'], /cannot hold .*@, \$, \|/],
      [['new', 'page', 'nav'], /src\/i18n\/en\.ts already has a "nav" section of texts/],
    ]) {
      const r = run(args, dir);
      assert.notEqual(r.status, 0, args.join(' '));
      assert.match(r.stderr, error);
    }
  } finally {
    dispose(dir);
  }
});

test('new writes nothing when a line it needs is missing; without a gallery, a component has its file and texts', () => {
  const dir = project('react', 'minimal');
  try {
    writeFileSync(join(dir, 'src/i18n/en.ts'), read(dir, 'src/i18n/en.ts').replace(/^.*New page names above.*\n/m, ''));
    const router = read(dir, 'src/router.ts');
    const r = run(['new', 'page', 'reports'], dir);
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /src\/i18n\/en\.ts has no line "New page names above \(create-bodyshell new page\)"/);
    assert.ok(!existsSync(join(dir, 'src/pages/ReportsPage.tsx')));
    assert.equal(read(dir, 'src/router.ts'), router);

    const out = json(run(['new', 'component', 'status-note', '--json'], dir));
    assert.deepEqual(out.files, ['src/components/ui/status-note.tsx (new)', 'src/i18n/en.ts', 'src/i18n/fr.ts']);
  } finally {
    dispose(dir);
  }
});

test('new is for React and Vue projects; elsewhere it points to the recipes of AGENTS.md', () => {
  const dir = project('slint', 'minimal');
  try {
    const r = run(['new', 'page', 'reports'], dir);
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /for a slint project, follow the recipes of AGENTS\.md/);
    assert.ok(existsSync(join(dir, 'AGENTS.md')));
  } finally {
    dispose(dir);
  }
  const outside = mkdtempSync(join(tmpdir(), 'ca-new-none-'));
  try {
    const r = run(['new', 'page', 'reports'], outside);
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /No bodyshell\.json here/);
  } finally {
    rmSync(outside, { recursive: true, force: true });
  }
});
