// --json: every command answers with one object on standard output, checked here against its schema in schema/,
// and its progress goes to standard error. Every failure gives { ok: false, error: { code, message, hint } }: each
// code is provoked below, GitHub's included, through a small server that stands in for its API (GITHUB_API_URL).

import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { asBodyshellError, ERROR_CODES } from '../dist/errors.js';
import { validator } from './schema.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const repo = join(here, '..', '..', '..');
const fixture = join(here, 'fixture');
const cli = join(here, '..', 'dist', 'cli.js');
const schemaDir = join(here, '..', 'schema');
const validate = validator(schemaDir);

// git commits without a configured name, and no GitHub token of this machine reaches the test server.
const ENV = { GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t', GITHUB_TOKEN: '', GH_TOKEN: '' };

const folders = [];
const tmp = () => {
  const dir = mkdtempSync(join(tmpdir(), 'ca-json-'));
  folders.push(dir);
  return dir;
};
after(() => folders.forEach((d) => rmSync(d, { recursive: true, force: true })));

/** The CLI as a child process, awaited: a test server in this process can answer it meanwhile. */
function run(args, { cwd = here, env = {} } = {}) {
  return new Promise((done) => {
    const child = spawn(process.execPath, [cli, ...args], { cwd, env: { ...process.env, ...ENV, ...env } });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => (stdout += d));
    child.stderr.on('data', (d) => (stderr += d));
    child.on('close', (status) => done({ status, stdout, stderr }));
  });
}

const git = (cwd, ...args) => execFileSync('git', args, { cwd, env: { ...process.env, ...ENV }, stdio: 'pipe' });

const used = new Set();
/** The one object a command printed, checked against its schema. */
function answer(r, schema) {
  let value;
  assert.doesNotThrow(() => (value = JSON.parse(r.stdout)), `standard output is not one JSON object:\n${r.stdout}\n${r.stderr}`);
  assert.deepEqual(validate(value, schema), [], `against ${schema}: ${r.stdout}`);
  used.add(schema);
  return value;
}

const provoked = new Set();
/** A failure: exit code 1, and the error object with this code. */
function failure(r, code, schema = 'error.schema.json') {
  const value = answer(r, schema);
  assert.equal(r.status, 1, r.stdout);
  assert.equal(value.ok, false);
  assert.equal(value.error.code, code, value.error.message);
  assert.ok(value.error.message && value.error.hint);
  provoked.add(code);
  return value;
}

/** A project made from the fixture, with a first commit (or none, with --no-git). */
async function project(profile, ...more) {
  const parent = tmp();
  const r = await run(['app', '-s', 'demo', '-p', profile, '--source', fixture, '-y', ...more], { cwd: parent });
  assert.equal(r.status, 0, r.stderr);
  return join(parent, 'app');
}

test('list --json: the templates with their profiles and modules; --components: the components of one', async () => {
  const r = await run(['list', '--source', fixture, '--json']);
  assert.equal(r.status, 0, r.stderr);
  const demo = answer(r, 'list.schema.json').templates.find((t) => t.stack === 'demo');
  assert.deepEqual(demo.profiles.find((p) => p.name === 'agent').modules, ['core', 'controls', 'agents'], 'the modules a profile keeps, closed');
  assert.deepEqual(demo.modules.find((m) => m.name === 'agents'), { name: 'agents', description: 'Chat', required: false, requires: ['controls'] });
  assert.deepEqual([demo.components, demo.releases], [true, null]);

  const all = answer(await run(['list', '--source', repo, '--json']), 'list.schema.json');
  const stack = (s) => all.templates.find((t) => t.stack === s);
  for (const s of ['vue', 'react', 'avalonia', 'zgx', 'gpui', 'gpui-ce']) assert.ok(stack(s)?.facets, `${s} has its facets`);
  assert.deepEqual(
    [stack('react').registry, stack('vue').registry, stack('svelte').registry, stack('avalonia').registry, stack('angular').registry],
    ['shadcn', 'shadcn-vue', 'shadcn-svelte', 'native', 'native'],
  );
  assert.deepEqual([stack('vue').facets.desktopShell, stack('winui').facets.platforms], ['tauri', ['windows']]);
  assert.equal(demo.facets.maturity, 'experimental');

  const parts = answer(await run(['list', '--stack', 'demo', '--components', '--source', fixture, '--json']), 'components.schema.json');
  assert.equal(parts.stack, 'demo');
  assert.deepEqual(parts.components.find((c) => c.name === 'chat-box').modules, ['agents']);
  const react = answer(await run(['list', '--stack', 'react', '--components', '--source', repo, '--json']), 'components.schema.json');
  assert.ok(react.components.some((c) => c.name === 'code-block' && c.description));
  assert.deepEqual(react.components.filter((c) => c.aliases.includes(c.name)).map((c) => c.name), [], 'no component is its own alias');
});

test('creating a project with --json: one answer on standard output, the progress on standard error, no question', async () => {
  const parent = tmp();
  const r = await run(['app', '--stack', 'demo', '--profile', 'agent', '--source', fixture, '--json'], { cwd: parent });
  assert.equal(r.status, 0, r.stderr);
  const made = answer(r, 'create.schema.json');
  assert.equal(basename(made.folder), 'app');
  assert.ok(existsSync(join(made.folder, 'bodyshell.json')));
  assert.deepEqual([made.profile, made.modules, made.git], ['agent', ['core', 'controls', 'agents'], 'committed']);
  assert.deepEqual(made.template, { stack: 'demo', version: null, ref: 'local', commit: made.template.commit, repository: null });
  assert.deepEqual(made.install, { command: 'npm install', ran: false, ok: null });
  assert.deepEqual(made.next, ['npm install', 'npm run dev']);
  assert.equal(made.names.slug, 'app');
  assert.match(r.stderr, /files written/);

  // Without a folder, --json asks nothing: it fails, and says what is missing.
  failure(await run(['--stack', 'demo', '--source', fixture, '--json'], { cwd: parent }), 'E_USAGE');
});

test('add --json: what came in; a change not committed, then a change on the same lines, are refused', async () => {
  const app = await project('minimal');
  const out = answer(await run(['add', 'agents', '--source', fixture, '--json'], { cwd: app }), 'add.schema.json');
  assert.deepEqual(out.added, { modules: ['agents'], components: [], brought: [] });
  assert.ok(out.files.includes('src/main.ts') && out.files.includes('bodyshell.json'));
  const again = answer(await run(['add', 'agents', 'card', '--source', fixture, '--json'], { cwd: app }), 'add.schema.json');
  assert.deepEqual([again.added.modules, again.present, again.files], [[], ['agents', 'card'], []]);

  const piece = await project('minimal');
  const brought = answer(await run(['add', 'ChatBox', '--source', fixture, '--json'], { cwd: piece }), 'add.schema.json');
  assert.deepEqual(brought.added.components, ['chat-box']);
  assert.equal(brought.reinstall, true, 'its npm package joins package.json');

  const mine = await project('minimal');
  const main = join(mine, 'src/main.ts');
  writeFileSync(main, readFileSync(main, 'utf8').replace('  button,', '  button, // mine').replace('];', ']; // mine'));
  const dirty = failure(await run(['add', 'agents', '--source', fixture, '--json'], { cwd: mine }), 'E_DIRTY_TREE');
  assert.deepEqual(dirty.error.details.files, ['src/main.ts']);
  git(mine, 'commit', '-qam', 'mine');
  const conflict = failure(await run(['add', 'agents', '--source', fixture, '--json'], { cwd: mine }), 'E_CONFLICT');
  assert.ok(existsSync(conflict.error.details.patch), 'the patch is kept in the project');
});

/** The files of a folder, relative and in alphabetical order, its .git aside. */
function filesOf(dir, sub = '', out = []) {
  for (const e of readdirSync(join(dir, sub), { withFileTypes: true })) {
    const path = sub ? `${sub}/${e.name}` : e.name;
    if (e.name === '.git') continue;
    if (e.isDirectory()) filesOf(dir, path, out);
    else out.push(path);
  }
  return out.sort();
}

test('--dry-run: creating a project and add say what they would write, write nothing, and the real run writes just that', async () => {
  const parent = tmp();
  const preview = answer(await run(['app', '-s', 'demo', '-p', 'agent', '--source', fixture, '--dry-run', '--json'], { cwd: parent }), 'create.schema.json');
  assert.equal(preview.dryRun, true);
  assert.ok(!existsSync(join(parent, 'app')), 'nothing is written');
  assert.deepEqual(preview.why, { core: 'required by the template', controls: 'needed by agents', agents: 'the agent profile' });
  assert.ok(preview.packages.includes('left-pad') && preview.leftOut.length > 0);
  const made = answer(await run(['app', '-s', 'demo', '-p', 'agent', '--source', fixture, '--json'], { cwd: parent }), 'create.schema.json');
  assert.deepEqual(filesOf(made.folder), preview.paths);

  const app = await project('minimal');
  const would = answer(await run(['add', 'agents', '--source', fixture, '--dry-run', '--json'], { cwd: app }), 'add.schema.json');
  assert.deepEqual([would.dryRun, would.added.modules, would.conflicts, would.uncommitted, would.packages], [true, ['agents'], [], [], ['left-pad']]);
  assert.equal(git(app, 'status', '--porcelain').toString(), '', 'nothing is written');
  const did = answer(await run(['add', 'agents', '--source', fixture, '--json'], { cwd: app }), 'add.schema.json');
  assert.deepEqual(did.files, would.files);
  const changed = git(app, 'status', '--porcelain', '--untracked-files=all').toString().split('\n').filter(Boolean).map((l) => l.slice(3)).sort();
  assert.deepEqual(changed, [...would.files].sort());

  // A change of the project's own on the lines the template changes: foreseen, not refused.
  const mine = await project('minimal');
  const main = join(mine, 'src/main.ts');
  writeFileSync(main, readFileSync(main, 'utf8').replace('  button,', '  button, // mine').replace('];', ']; // mine'));
  const dirty = answer(await run(['add', 'agents', '--source', fixture, '--dry-run', '--json'], { cwd: mine }), 'add.schema.json');
  assert.deepEqual([dirty.uncommitted, dirty.conflicts], [['src/main.ts'], ['src/main.ts']]);
  git(mine, 'commit', '-qam', 'mine');
  const clash = answer(await run(['add', 'agents', '--source', fixture, '--dry-run', '--json'], { cwd: mine }), 'add.schema.json');
  assert.deepEqual([clash.uncommitted, clash.conflicts], [[], ['src/main.ts']]);
});

test('show, verify and new answer with --json as their schemas say', async () => {
  const shown = answer(await run(['show', 'ChatBox', '--stack', 'demo', '--source', fixture, '--json']), 'show.schema.json');
  assert.deepEqual([shown.name, shown.api, shown.examples], ['chat-box', null, []]);
  const block = answer(await run(['show', 'code-block', '--stack', 'react', '--source', repo, '--json']), 'show.schema.json');
  assert.ok(block.api && block.examples.length, 'the API and the examples of the registry');

  const app = await project('minimal', '--no-git');
  const record = JSON.parse(readFileSync(join(app, 'bodyshell.json'), 'utf8'));
  writeFileSync(join(app, 'bodyshell.json'), JSON.stringify({ ...record, verify: ['node -e "process.exit(0)"', 'node -e "process.exit(2)"'] }));
  const failed = failure(await run(['verify', '--json'], { cwd: app }), 'E_CHECK_FAILED', 'verify.schema.json');
  assert.deepEqual(failed.steps.map((s) => [s.ok, s.exitCode]), [[true, 0], [false, 2]]);
  assert.deepEqual(failed.error.details.failed, ['node -e "process.exit(2)"']);
  writeFileSync(join(app, 'bodyshell.json'), JSON.stringify({ ...record, verify: ['node -e "process.exit(0)"'] }));
  const passed = answer(await run(['verify', '--json'], { cwd: app }), 'verify.schema.json');
  assert.deepEqual([passed.ok, passed.steps.length, 'error' in passed], [true, 1, false]);

  const parent = tmp();
  assert.equal((await run(['web', '-s', 'react', '-p', 'minimal', '--source', repo, '--no-git', '-y'], { cwd: parent })).status, 0);
  const made = answer(await run(['new', 'page', 'reports', '--json'], { cwd: join(parent, 'web') }), 'new.schema.json');
  assert.deepEqual([made.kind, made.files[0]], ['page', 'src/pages/ReportsPage.tsx (new)']);
});

/** A folder that holds these files: { 'path/in/it': 'text' }. */
function folderWith(files) {
  const dir = tmp();
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(join(dir, path, '..'), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  return dir;
}

test('each local failure: its code, a message and a hint, on standard output with --json and on standard error without', async () => {
  const parent = tmp();
  const at = (name) => join(parent, name);
  const cases = [
    [['--bogus'], 'E_USAGE'],
    [['new', 'widget', 'x'], 'E_USAGE'],
    [[here, '-s', 'demo', '--source', fixture], 'E_NOT_EMPTY'],
    [['list', '--stack', 'nope', '--source', fixture], 'E_UNKNOWN_STACK'],
    [[at('a'), '-s', 'nope', '--source', fixture], 'E_UNKNOWN_STACK'],
    [[at('b'), '-s', 'demo', '-p', 'nope', '--source', fixture], 'E_UNKNOWN_PROFILE'],
    [[at('c'), '-s', 'demo', '--with', 'nope', '--source', fixture], 'E_UNKNOWN_MODULE'],
    [[at('d'), '-s', 'demo', '--without', 'core', '--source', fixture], 'E_INVALID_SELECTION'],
    [[at('e'), '-s', 'demo', '-p', 'agent', '--without', 'controls', '--source', fixture], 'E_INVALID_SELECTION'],
    [['show', 'nope', '--stack', 'demo', '--source', fixture], 'E_UNKNOWN_COMPONENT'],
  ];
  for (const [args, code] of cases) failure(await run([...args, '--json'], { cwd: parent }), code);

  const unknown = failure(await run([at('f'), '-s', 'demo', '--with', 'nope', '--source', fixture, '--json'], { cwd: parent }), 'E_UNKNOWN_MODULE');
  assert.deepEqual(unknown.error.details, { module: 'nope', modules: ['core', 'controls', 'agents', 'gallery'] });
  const outside = tmp();
  failure(await run(['add', 'agents', '--source', fixture, '--json'], { cwd: outside }), 'E_NOT_A_PROJECT');
  failure(await run(['verify', '--json'], { cwd: outside }), 'E_NOT_A_PROJECT');
  const app = await project('minimal');
  failure(await run(['add', 'nope', '--source', fixture, '--json'], { cwd: app }), 'E_UNKNOWN_MODULE');
  failure(await run(['new', 'page', 'reports', '--json'], { cwd: app }), 'E_UNSUPPORTED');

  // "new" in a React project that already has the page, or lacks a file it writes to.
  const react = JSON.stringify({ template: 'react', version: null, ref: 'local', commit: null, repository: null, profile: 'minimal', modules: [], name: 'X', createdWith: 'create-bodyshell@0' });
  failure(await run(['new', 'page', 'reports', '--json'], { cwd: folderWith({ 'bodyshell.json': react, 'src/pages/ReportsPage.tsx': '' }) }), 'E_EXISTS');
  failure(await run(['new', 'page', 'reports', '--json'], { cwd: folderWith({ 'bodyshell.json': react }) }), 'E_MISSING_ANCHOR');

  // A template whose manifest is wrong.
  const broken = tmp();
  cpSync(fixture, broken, { recursive: true });
  const manifestPath = join(broken, 'templates', 'demo', 'bodyshell.template.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  manifest.profiles.minimal.modules = ['nope'];
  writeFileSync(manifestPath, JSON.stringify(manifest));
  failure(await run(['list', '--source', broken, '--json']), 'E_TEMPLATE');

  // Without --json: nothing on standard output; the message, its code and the hint on standard error.
  const plain = await run([here, '-s', 'demo', '--source', fixture]);
  assert.equal(plain.status, 1);
  assert.doesNotMatch(plain.stdout, /\{/);
  assert.match(plain.stderr, /exists and is not empty \[E_NOT_EMPTY\]\nhint {2}Choose a new folder/);
  assert.equal(readdirSync(parent).length, 0, 'no failure left a folder behind');
});

/** A stand-in for the GitHub API: `routes(path)` gives [status, body, headers], or null for 404. */
async function github(routes) {
  const server = createServer((req, res) => {
    const [status, body, headers] = routes(req.url) ?? [404, '{"message":"Not Found"}'];
    res.writeHead(status, { 'content-type': 'application/json', ...headers });
    res.end(body);
  });
  await new Promise((ready) => server.listen(0, '127.0.0.1', ready));
  const url = `http://127.0.0.1:${server.address().port}`;
  return { url, close: () => new Promise((closed) => server.close(closed)) };
}

test("GitHub's failures: refused, private or missing, rate limit, unknown release, unreachable", async () => {
  const cases = [
    // A token GitHub refuses.
    [() => [401, '{"message":"Bad credentials"}'], { GITHUB_TOKEN: 'wrong' }, ['list', '--repo', 'o/r'], 'E_AUTH'],
    // No token, and the repository itself answers 404: private, or not there.
    [() => null, {}, ['list', '--repo', 'o/r'], 'E_AUTH'],
    // The repository is there, the branch is not.
    [(p) => (p === '/repos/o/r' ? [200, '{}'] : null), {}, ['list', '--repo', 'o/r', '--ref', 'nope'], 'E_NOT_FOUND'],
    [() => [403, '{"message":"rate limit"}', { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1900000000' }], {}, ['list', '--repo', 'o/r'], 'E_RATE_LIMIT'],
    [
      (p) => (p.startsWith('/repos/o/r/git/matching-refs/tags/demo-v') ? [200, '[{"ref":"refs/tags/demo-v1.0.0"}]'] : null),
      {},
      ['new-app', '--stack', 'demo', '--version', '9.9.9', '--repo', 'o/r', '--no-git'],
      'E_UNKNOWN_VERSION',
    ],
  ];
  const parent = tmp();
  for (const [routes, env, args, code] of cases) {
    const server = await github(routes);
    try {
      const value = failure(await run([...args, '--json'], { cwd: parent, env: { GITHUB_API_URL: server.url, ...env } }), code);
      if (code === 'E_UNKNOWN_VERSION') assert.deepEqual(value.error.details.released, ['1.0.0']);
    } finally {
      await server.close();
    }
  }
  // Nobody answers.
  const gone = await github(() => null);
  await gone.close();
  failure(await run(['list', '--repo', 'o/r', '--json'], { cwd: parent, env: { GITHUB_API_URL: gone.url } }), 'E_NETWORK');
});

test('recommend --json: the ranking, the reasons, the commands; an unknown need is refused; needs.json matches its schema', async () => {
  const ranked = answer(await run(['recommend', '--needs', 'desktop,agent-ui,rust', '--source', repo, '--json']), 'recommend.schema.json');
  assert.deepEqual([ranked.ranking[0].stack, ranked.ranking[0].score, ranked.ranking[0].command], ['gpui-ce', 3, 'npx create-bodyshell my-app --stack gpui-ce --profile agent']);
  assert.deepEqual(ranked.needs.map((n) => n.id), ['desktop', 'agent-ui', 'rust']);
  const alone = answer(await run(['recommend', '--source', repo, '--json']), 'recommend.schema.json');
  assert.deepEqual([alone.ranking, alone.needs], [[], []]);
  assert.ok(alone.vocabulary.length > 10);
  const refused = failure(await run(['recommend', 'desktop', 'blockchain', '--source', repo, '--json']), 'E_UNKNOWN_NEED');
  assert.deepEqual(refused.error.details.unknown, ['blockchain']);
  assert.deepEqual(validate(JSON.parse(readFileSync(join(here, '..', 'needs.json'), 'utf8')), 'needs.schema.json'), []);
  used.add('needs.schema.json');
});

test('base-components.json matches its schema: the 24 names of docs/gui-components.md, each once', () => {
  const base = JSON.parse(readFileSync(join(here, '..', 'base-components.json'), 'utf8'));
  assert.deepEqual(validate(base, 'base-components.schema.json'), []);
  used.add('base-components.schema.json');
  const names = base.components.map((c) => c.name);
  assert.equal(new Set(names).size, 24);
  // The table of docs/gui-components.md lists the same names.
  const doc = readFileSync(join(repo, 'docs', 'gui-components.md'), 'utf8');
  const section = doc.slice(doc.indexOf('## The 24 components'), doc.indexOf('## Recommended'));
  assert.deepEqual([...section.matchAll(/^\| `([a-z-]+)` \|/gm)].map((m) => m[1]), names);
});

test("every template's manifest matches bodyshell.template.schema.json, the fixture's too", () => {
  const manifests = readdirSync(join(repo, 'templates'))
    .map((s) => join(repo, 'templates', s, 'bodyshell.template.json'))
    .filter((p) => existsSync(p))
    .concat(join(fixture, 'templates', 'demo', 'bodyshell.template.json'));
  assert.ok(manifests.length > 10);
  for (const path of manifests) {
    assert.deepEqual(validate(JSON.parse(readFileSync(path, 'utf8')), 'bodyshell.template.schema.json'), [], path);
  }
});

test("the tests' validator refuses what the schemas exclude", () => {
  assert.deepEqual(validate({ ok: true, templates: [] }, 'list.schema.json'), []);
  assert.match(validate({ ok: true, templates: [], more: 1 }, 'list.schema.json').join(), /"more" is not in the schema/);
  assert.match(validate({ ok: true }, 'list.schema.json').join(), /"templates" is missing/);
  assert.match(validate({ ok: 'yes', templates: [] }, 'list.schema.json').join(), /should be true/);
  assert.match(validate({ ok: false, error: { code: 'E_NOPE', message: 'm', hint: 'h' } }, 'error.schema.json').join(), /is not one of/);
  assert.match(validate({ ok: false, steps: [] }, 'verify.schema.json').join(), /"error" is missing/);
  const error = { code: 'E_CHECK_FAILED', message: 'm', hint: 'h' };
  assert.match(validate({ ok: true, steps: [], error }, 'verify.schema.json').join(), /excludes/);
  assert.deepEqual(validate({ ok: false, steps: [], error }, 'verify.schema.json'), []);
});

test('add of native items in a project made otherwise: the answer, and the codes of its failures', async () => {
  const src = tmp();
  cpSync(join(here, 'fixture-native'), src, { recursive: true });
  assert.equal((await run(['registry', '--source', src])).status, 0);
  const registry = join(src, 'registry', 'kit');
  const other = tmp();
  writeFileSync(join(other, 'Cargo.toml'), '[package]\nname = "other"\nversion = "0.1.0"\n\n[dependencies]\n');
  const add = (...args) => run(['add', ...args, '--registry', registry, '--json'], { cwd: other });
  failure(await add('slider'), 'E_TOOLKIT_MISSING');
  writeFileSync(join(other, 'Cargo.lock'), '[[package]]\nname = "gpui_ce_kit"\nversion = "0.2.9"\n');
  failure(await add('slider'), 'E_TOOLKIT_VERSION');
  writeFileSync(join(other, 'Cargo.lock'), '[[package]]\nname = "gpui_ce_kit"\nversion = "0.3.1"\n');
  failure(await add('slipper'), 'E_UNKNOWN_ITEM');
  writeFileSync(join(other, 'item.json'), JSON.stringify({ name: 'x', files: [] }));
  failure(await add('item.json'), 'E_INVALID_ITEM');
  const done = answer(await add('slider'), 'add.schema.json');
  assert.deepEqual(done.added, { modules: [], components: ['slider'], brought: ['base'] });
  assert.deepEqual(done.native.toolkit, { crate: 'gpui_ce_kit', version: '0.3.1' });
});

test('every code is provoked above, the schema lists the same codes as the tool, and every schema is used', () => {
  assert.equal(asBodyshellError(new TypeError('a bug')).code, 'E_INTERNAL');
  provoked.add('E_INTERNAL');
  const schema = JSON.parse(readFileSync(join(schemaDir, 'error.schema.json'), 'utf8'));
  assert.deepEqual(schema.$defs.error.properties.code.enum, [...ERROR_CODES]);
  assert.deepEqual(ERROR_CODES.filter((c) => !provoked.has(c)), [], 'codes no test provokes');
  // The template manifest and the native registry item are files, not answers; native.test.mjs checks the item.
  const files = ['bodyshell.template.schema.json', 'registry-item.native.schema.json'];
  const answers = readdirSync(schemaDir).filter((f) => f.endsWith('.schema.json') && !files.includes(f));
  assert.deepEqual(answers.filter((f) => !used.has(f)), [], 'schemas no test checks an answer against');
});
