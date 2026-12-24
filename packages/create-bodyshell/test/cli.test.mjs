import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { apiPage, loadApiParser, readApi } from '../dist/api.js';
import { leadingComment, loadCatalog } from '../dist/components.js';
import { examplesOf } from '../dist/examples.js';
import { buildContract, contrast, judge, parseColor, toHex } from '../dist/tokens.js';
import { evaluate } from '../dist/expr.js';
import { copyTemplate } from '../dist/generate.js';
import { matches } from '../dist/glob.js';
import { applyMarkers, keptLines } from '../dist/markers.js';
import { deriveNames } from '../dist/names.js';
import { loadManifest, resolveModules } from '../dist/manifest.js';

const here = fileURLToPath(new URL('.', import.meta.url));
const fixture = join(here, 'fixture');
const cli = join(here, '..', 'dist', 'cli.js');

const run = (args, cwd) => execFileSync(process.execPath, [cli, ...args], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const tmp = () => mkdtempSync(join(tmpdir(), 'ca-test-'));

test('conditions', () => {
  const s = new Set(['a', 'b']);
  assert.equal(evaluate('a && b', s), true);
  assert.equal(evaluate('a && !b', s), false);
  assert.equal(evaluate('c || (a && b)', s), true);
  assert.throws(() => evaluate('a &&', s));
});

test('globs', () => {
  assert.ok(matches('src/**', 'src/a/b.ts'));
  assert.ok(matches('src/**/*.vue', 'src/x.vue'));
  assert.ok(matches('src/agents', 'src/agents/chat.ts'));
  assert.ok(matches('src/{a,b}.ts', 'src/b.ts'));
  assert.ok(!matches('src/*.ts', 'src/a/b.ts'));
});

test('markers', () => {
  const text = ['a', '// @bodyshell:if x', 'b', '// @bodyshell:else', 'c', '// @bodyshell:end', '{/* @bodyshell:if y */}', 'd', '{/* @bodyshell:end */}'].join('\n');
  assert.equal(applyMarkers(text, new Set(['x'])), 'a\nb');
  assert.equal(applyMarkers(text, new Set(['y'])), 'a\nc\nd');
  assert.equal(applyMarkers('plain', new Set()), null);
  assert.throws(() => applyMarkers('// @bodyshell:if x\nb', new Set()), /never closed/);
});

test('names', () => {
  const n = deriveNames('my-agent');
  assert.deepEqual(n, { name: 'My Agent', slug: 'my-agent', snake: 'my_agent', constant: 'MY_AGENT', pascal: 'MyAgent', id: 'com.example.my-agent', initial: 'M' });
  assert.equal(deriveNames('Éclair 2').slug, 'eclair-2');
  assert.equal(deriveNames('3d viewer').pascal, 'App3dViewer');
});

test('module resolution', () => {
  const m = loadManifest(join(fixture, 'templates', 'demo'));
  assert.deepEqual(resolveModules(m, 'agent').modules, ['core', 'controls', 'agents']);
  assert.deepEqual(resolveModules(m, 'minimal', ['gallery']).modules, ['core', 'controls', 'gallery']);
  assert.throws(() => resolveModules(m, 'agent', [], ['controls']), /needs "controls"/);
  assert.throws(() => resolveModules(m, 'nope'), /Unknown profile/);
  // a module kept on request: in no profile, not even "*", only with --with (and what it needs comes with it)
  const asked = structuredClone(m);
  asked.modules.live = { title: 'Live', description: 'A real agent', requires: ['agents'], onRequest: true };
  assert.ok(!resolveModules(asked, 'full').modules.includes('live'));
  assert.deepEqual(resolveModules(asked, 'minimal', ['live']).modules, ['core', 'controls', 'agents', 'live']);
});

test('generate the agent profile', () => {
  const dir = tmp();
  const target = join(dir, 'my-agent');
  run(['my-agent', '--stack', 'demo', '--profile', 'agent', '--source', fixture, '--no-git', '--yes'], dir);
  const main = readFileSync(join(target, 'src/main.ts'), 'utf8');
  assert.match(main, /import \{ chat \}/);
  assert.match(main, /const agentsGallery = null/);
  assert.doesNotMatch(main, /@bodyshell/);
  assert.match(main, /My Agent entry, id com\.example\.my-agent/);
  assert.ok(!existsSync(join(target, 'src/gallery')));
  assert.ok(!existsSync(join(target, 'ci-only.txt')));
  assert.ok(!existsSync(join(target, 'bodyshell.template.json')));
  assert.ok(existsSync(join(target, 'src/MyAgent/MyAgent.csproj')));
  assert.match(readFileSync(join(target, 'src/MyAgent/MyAgent.csproj'), 'utf8'), /Include="Chat"[\s\S]*<RootNamespace>MyAgent</);
  assert.equal(readFileSync(join(target, 'LICENSE'), 'utf8'), 'Copyright Demo App contributors\n');
  const pkg = JSON.parse(readFileSync(join(target, 'package.json'), 'utf8'));
  assert.equal(pkg.name, 'my-agent');
  assert.ok(pkg.dependencies['left-pad']);
  const record = JSON.parse(readFileSync(join(target, 'bodyshell.json'), 'utf8'));
  assert.equal(record.profile, 'agent');
  assert.deepEqual(record.modules, ['core', 'controls', 'agents']);
  rmSync(dir, { recursive: true, force: true });
});

test('generate the minimal profile drops the agents module and its npm package', () => {
  const dir = tmp();
  const target = join(dir, 'tool');
  run(['tool', '-s', 'demo', '-p', 'minimal', '--source', fixture, '--no-git', '-y'], dir);
  const main = readFileSync(join(target, 'src/main.ts'), 'utf8');
  assert.doesNotMatch(main, /chat/);
  assert.ok(!existsSync(join(target, 'src/agents')));
  const pkg = JSON.parse(readFileSync(join(target, 'package.json'), 'utf8'));
  assert.equal(pkg.dependencies['left-pad'], undefined);
  assert.equal(pkg.main, undefined);
  assert.doesNotMatch(readFileSync(join(target, 'src/Tool/Tool.csproj'), 'utf8'), /Chat/);
  const messages = JSON.parse(readFileSync(join(target, 'src/locales/en.json'), 'utf8'));
  assert.deepEqual(messages, { app: { title: 'Tool' }, pages: ['home'] });
  rmSync(dir, { recursive: true, force: true });
});

test('full profile keeps the gallery page of each module', () => {
  const dir = tmp();
  run(['all', '-s', 'demo', '--source', fixture, '--no-git', '-y'], dir);
  assert.ok(existsSync(join(dir, 'all/src/gallery/agents.ts')));
  assert.match(readFileSync(join(dir, 'all/src/main.ts'), 'utf8'), /import \{ agentsGallery \}/);
  const messages = JSON.parse(readFileSync(join(dir, 'all/src/locales/en.json'), 'utf8'));
  assert.equal(messages.gallery.title, 'Gallery');
  assert.deepEqual(messages.pages, ['home', 'chat']);
  rmSync(dir, { recursive: true, force: true });
});

test('a name that holds a token is not replaced twice', () => {
  const dir = tmp();
  const target = join(dir, 'demo-app-two');
  run(['demo-app-two', '-s', 'demo', '-p', 'minimal', '--source', fixture, '--no-git', '-y'], dir);
  assert.match(readFileSync(join(target, 'src/main.ts'), 'utf8'), /Demo App Two entry, id com\.example\.demo-app-two\n/);
  assert.equal(JSON.parse(readFileSync(join(target, 'package.json'), 'utf8')).name, 'demo-app-two');
  rmSync(dir, { recursive: true, force: true });
});

test('add a module to a generated project', () => {
  const dir = tmp();
  const target = join(dir, 'grow');
  run(['grow', '-s', 'demo', '-p', 'minimal', '--source', fixture, '-y'], dir);
  // A change of the user's own, which the patch must keep.
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '--allow-empty', '-q', '-m', 'x'], { cwd: target });
  run(['add', 'agents', '--source', fixture], target);
  const main = readFileSync(join(target, 'src/main.ts'), 'utf8');
  assert.match(main, /import \{ chat \}/);
  assert.ok(existsSync(join(target, 'src/agents/chat.ts')));
  assert.deepEqual(JSON.parse(readFileSync(join(target, 'bodyshell.json'), 'utf8')).modules, ['core', 'controls', 'agents']);
  rmSync(dir, { recursive: true, force: true });
});

test('adding a component leaves its module settings out of shared translations until the module is added', () => {
  const dir = tmp();
  const source = join(dir, 'source');
  cpSync(fixture, source, { recursive: true });
  const demo = join(source, 'templates/demo');
  const manifest = join(demo, 'bodyshell.template.json');
  const data = JSON.parse(readFileSync(manifest, 'utf8'));
  data.components.messages.push('src/locales/labels.ts');
  writeFileSync(manifest, JSON.stringify(data));
  writeFileSync(join(demo, 'src/locales/labels.ts'), [
    '// @bodyshell:if agents', 'chat', '// @bodyshell:end',
    '// @bodyshell:if project:agents', 'settings', '// @bodyshell:end', '',
  ].join('\n'));
  const target = join(dir, 'piece');
  run(['piece', '-s', 'demo', '-p', 'minimal', '--source', source, '--no-git', '-y'], dir);
  const labels = () => readFileSync(join(target, 'src/locales/labels.ts'), 'utf8').trim().split(/\r?\n/);
  run(['add', 'chat-box', '--source', source], target);
  assert.deepEqual(labels(), ['chat']);
  run(['add', 'agents', '--source', source], target);
  assert.deepEqual(labels(), ['chat', 'settings']);
});

test('add a component to a generated project', () => {
  const dir = tmp();
  const target = join(dir, 'piece');
  run(['piece', '-s', 'demo', '-p', 'minimal', '--source', fixture, '-y'], dir);
  const out = run(['add', 'ChatBox', '--source', fixture], target);
  assert.match(out, /Added chat-box/);
  // The component and its shared file, not the rest of its module.
  assert.ok(existsSync(join(target, 'src/ui/ChatBox.ts')));
  assert.ok(existsSync(join(target, 'src/ui/lib/format.ts')));
  assert.ok(!existsSync(join(target, 'src/agents/chat.ts')));
  assert.doesNotMatch(readFileSync(join(target, 'src/main.ts'), 'utf8'), /chat/);
  // Its texts as its module has them, and its npm package.
  assert.deepEqual(JSON.parse(readFileSync(join(target, 'src/locales/en.json'), 'utf8')).pages, ['home', 'chat']);
  assert.equal(JSON.parse(readFileSync(join(target, 'package.json'), 'utf8')).dependencies['left-pad'], '1.3.0');
  const record = JSON.parse(readFileSync(join(target, 'bodyshell.json'), 'utf8'));
  assert.deepEqual(record.components, ['chat-box']);
  assert.match(run(['add', 'card', '--source', fixture], target), /already in the project/);
  // Adding the module later applies cleanly and folds the component into it.
  execFileSync('git', ['add', '-A'], { cwd: target });
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '-m', 'chat box'], { cwd: target });
  run(['add', 'agents', '--source', fixture], target);
  assert.ok(existsSync(join(target, 'src/agents/chat.ts')));
  const after = JSON.parse(readFileSync(join(target, 'bodyshell.json'), 'utf8'));
  assert.deepEqual(after.modules, ['core', 'controls', 'agents']);
  assert.equal(after.components, undefined);
  assert.throws(() => run(['add', 'nope', '--source', fixture], target), /Unknown module or component: nope/);
  rmSync(dir, { recursive: true, force: true });
});

test("add keeps each file's line endings where git's core.autocrlf is on, as Git for Windows sets it", () => {
  for (const repository of [false, true]) {
    const dir = tmp();
    const target = join(dir, 'lines');
    run(['lines', '-s', 'demo', '-p', 'minimal', '--source', fixture, ...(repository ? [] : ['--no-git']), '-y'], dir);
    // A file of the user's in CRLF, which the patch changes: it keeps them.
    const main = join(target, 'src/main.ts');
    writeFileSync(main, readFileSync(main, 'utf8').replace(/\n/g, '\r\n'));
    const env = { ...process.env, GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: 'core.autocrlf', GIT_CONFIG_VALUE_0: 'true' };
    // As a clone where core.autocrlf is on: git sees no change, the index knowing the file as it is.
    if (repository) execFileSync('git', ['add', '-A'], { cwd: target, env });
    execFileSync(process.execPath, [cli, 'add', 'agents', '--source', fixture], { cwd: target, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    const changed = readFileSync(main, 'utf8');
    assert.match(changed, /import \{ chat \}/);
    assert.doesNotMatch(changed, /(^|[^\r])\n/, `${repository ? 'repository' : 'no repository'}: src/main.ts keeps CRLF`);
    // The template's files, new or changed, keep their line feeds.
    for (const file of ['src/agents/chat.ts', 'src/locales/en.json']) {
      assert.doesNotMatch(readFileSync(join(target, file), 'utf8'), /\r/, `${repository ? 'repository' : 'no repository'}: ${file} keeps LF`);
    }
    rmSync(dir, { recursive: true, force: true });
  }
});

test('add writes into a project without a repository of its own that sits inside another repository', () => {
  const dir = tmp();
  execFileSync('git', ['init', '-q'], { cwd: dir });
  const target = join(dir, 'apps', 'nested');
  mkdirSync(join(dir, 'apps'));
  run(['nested', '-s', 'demo', '-p', 'minimal', '--source', fixture, '--no-git', '-y'], join(dir, 'apps'));
  assert.ok(!existsSync(join(target, '.git')));
  run(['add', 'ChatBox', '--source', fixture], target);
  assert.ok(existsSync(join(target, 'src/ui/ChatBox.ts')));
  assert.deepEqual(JSON.parse(readFileSync(join(target, 'bodyshell.json'), 'utf8')).components, ['chat-box']);
  rmSync(dir, { recursive: true, force: true });
});

test('list the components of a template', () => {
  const out = run(['list', '--stack', 'demo', '--components', '--source', fixture]);
  assert.match(out, /card +\S*\[core\]/);
  assert.match(out, /chat-box +\S*\[agents\] A chat box/);
});

test('build the registry of a template', () => {
  const dir = tmp();
  run(['registry', '--source', fixture, '--out', dir]);
  const item = JSON.parse(readFileSync(join(dir, 'demo', 'chat-box.json'), 'utf8'));
  assert.equal(item.type, 'registry:ui');
  assert.deepEqual(item.dependencies, ['left-pad@^1.3.0']);
  assert.deepEqual(item.files.map((f) => f.path), ['components/ui/bodyshell/ChatBox.ts', 'components/ui/bodyshell/card.ts', 'components/ui/bodyshell/lib/format.ts']);
  assert.match(item.files[0].content, /from '\.\/card';/);
  const index = JSON.parse(readFileSync(join(dir, 'demo', 'registry.json'), 'utf8'));
  assert.deepEqual(index.items.map((i) => i.name), ['card', 'chat-box']);
  assert.match(run(['registry', '--source', fixture, '--out', dir, '--check']), /up to date/);
  // Each item has its page and its API.
  assert.deepEqual(item.meta.api, { parts: [] });
  assert.match(readFileSync(join(dir, 'demo', 'docs', 'chat-box.md'), 'utf8'), /^# Chat box\n\nA chat box: a card holding the conversation\./);
  writeFileSync(join(dir, 'demo', 'docs', 'gone.md'), '# Gone\n');
  assert.throws(() => run(['registry', '--source', fixture, '--out', dir, '--check']), (e) => /docs\/gone\.md has no component any more/.test(e.stdout));
  rmSync(dir, { recursive: true, force: true });
});

test('the API of a React component: props, defaults, variants, inherited types, exported types, labels', async () => {
  await loadApiParser();
  const api = readApi('src/ui/thing.tsx', [
    '// A thing.',
    'import { cva, type VariantProps } from "class-variance-authority";',
    'import * as React from "react";',
    '',
    'const thingVariants = cva("base", { variants: { size: { sm: "a", lg: "b" } }, defaultVariants: { size: "sm" } });',
    '',
    '/** One option. */',
    'interface Option {',
    '  /** Its id. */',
    '  id: string;',
    '  label?: string;',
    '}',
    '',
    'type Status = "idle" | "busy";',
    '',
    'function Thing({ size = "sm", count = 3, ...props }: React.ComponentProps<"div"> & VariantProps<typeof thingVariants> & {',
    '  /** How many. */',
    '  count?: number;',
    '  readonly options: ReadonlyArray<Option>;',
    '  readonly labels: { readonly close: string; readonly open: string };',
    '  onPick?: (id: string) => void;',
    '}) { return null; }',
    '',
    'function ThingItem(props: Omit<React.ComponentProps<"button">, "type">) { return null; }',
    'function Inner() { return null; }',
    '',
    'export { Thing, ThingItem, thingVariants, type Option, type Status };',
  ].join('\n'));
  assert.deepEqual(api.parts.map((p) => p.name), ['Thing', 'ThingItem']);
  const [thing, item] = api.parts;
  assert.deepEqual(thing.props.map((p) => p.name), ['size', 'count', 'options', 'labels', 'onPick']);
  assert.deepEqual(thing.props[0], { name: 'size', type: '"sm" | "lg"', required: false, default: '"sm"' });
  assert.deepEqual(thing.props[1], { name: 'count', type: 'number', required: false, default: '3', description: 'How many.' });
  assert.equal(thing.props[2].required, true);
  assert.deepEqual(thing.inherits, [{ type: 'React.ComponentProps<"div">', from: 'react' }]);
  assert.deepEqual(item, { name: 'ThingItem', props: [], inherits: [{ type: 'Omit<React.ComponentProps<"button">, "type">', from: 'react' }] });
  assert.deepEqual(api.types, [
    { name: 'Option', description: 'One option.', fields: [{ name: 'id', type: 'string', required: true, description: 'Its id.' }, { name: 'label', type: 'string', required: false }] },
    { name: 'Status', type: '"idle" | "busy"' },
  ]);
  assert.deepEqual(api.texts, { via: 'labels', keys: ['close', 'open'] });
  const page = apiPage({ title: 'Thing', description: 'A thing.', facts: [], api });
  assert.match(page, /\| `size` \| `"sm" \\\| "lg"` \| `"sm"` \|  \|/);
  assert.match(page, /It also takes the props of `React\.ComponentProps<"div">` \(from `react`\)\./);
});

test('the API of a Vue component: props, defaults, v-models, events, slots, exported types, i18n keys', async () => {
  await loadApiParser();
  const api = readApi('src/ui/List.vue', [
    '<script setup lang="ts" generic="T extends { id: string }">',
    '// A list.',
    "import { useI18n } from 'vue-i18n'",
    '',
    'export interface Entry {',
    '  /** Its id. */',
    '  id: string',
    '}',
    '',
    'const props = withDefaults(defineProps<{',
    '  /** The entries. */',
    '  items: T[]',
    '  dense?: boolean',
    '  max?: number',
    '}>(), { dense: false, max: () => 10 })',
    '',
    'const emit = defineEmits<{',
    '  /** An entry was picked. */',
    '  pick: [id: string, index: number]',
    '  clear: []',
    '}>()',
    '',
    '/** The entry open. */',
    "const open = defineModel<string>('open', { default: '' })",
    'const { t } = useI18n()',
    "const label = t('list.title')",
    'const kind = t(`list.kind.${props.max}`)',
    '</script>',
    '',
    '<template>',
    '  <ul>',
    '    <!-- Above the list. -->',
    '    <slot name="header" :count="items.length" />',
    '    <li v-for="item in items" :key="item.id"><slot :item="item" /></li>',
    '    <slot :name="`row-${props.max}`" />',
    '  </ul>',
    '</template>',
  ].join('\n'));
  const [part] = api.parts;
  assert.equal(part.name, 'List');
  assert.equal(part.generic, 'T extends { id: string }');
  assert.deepEqual(part.props, [
    { name: 'items', type: 'T[]', required: true, description: 'The entries.' },
    { name: 'dense', type: 'boolean', required: false, default: 'false' },
    { name: 'max', type: 'number', required: false, default: '10' },
    { name: 'open', type: 'string', required: false, default: "''", description: 'The entry open.', model: 'v-model:open' },
  ]);
  assert.deepEqual(api.events, [
    { name: 'pick', payload: 'id: string, index: number', description: 'An entry was picked.' },
    { name: 'clear', payload: '' },
    { name: 'update:open', payload: 'value: string' },
  ]);
  assert.deepEqual(api.slots, [
    { name: 'header', props: 'count', description: 'Above the list.' },
    { name: 'default', props: 'item' },
    { name: 'row-<props.max>', props: '' },
  ]);
  assert.deepEqual(api.types, [{ name: 'Entry', fields: [{ name: 'id', type: 'string', required: true, description: 'Its id.' }] }]);
  assert.deepEqual(api.texts, { via: 'i18n', keys: ['list.kind.…', 'list.title'] });
});

test('the API of a Svelte component: props, defaults, bindable props, generics, module types, i18n keys', async () => {
  await loadApiParser();
  const api = readApi('src/ui/Picker.svelte', [
    '<script lang="ts" module>',
    '  /** One choice. */',
    '  export interface Choice {',
    '    /** Its value. */',
    '    value: string',
    '  }',
    '</script>',
    '',
    '<script lang="ts" generics="T extends Choice">',
    '  // A picker.',
    "  import type { Snippet } from 'svelte'",
    "  import type { HTMLAttributes } from 'svelte/elements'",
    "  import { t } from '@/i18n/index.svelte'",
    '',
    '  interface Props extends HTMLAttributes<HTMLDivElement> {',
    '    /** The choices. */',
    '    items: T[]',
    '    value?: string',
    '    open?: boolean',
    '    size?: number',
    '    footer?: Snippet',
    '    onpick?: (value: string) => void',
    '  }',
    '',
    "  let { items, value = $bindable(), open = $bindable(false), size = 2, footer, onpick, ...rest }: Props = $props()",
    '</script>',
    '',
    "<div {...rest} aria-label={t('picker.label')}>{t(`picker.size.${size}`)}</div>",
  ].join('\n'));
  const [part] = api.parts;
  assert.equal(part.name, 'Picker');
  assert.equal(part.generic, 'T extends Choice');
  assert.deepEqual(part.props, [
    { name: 'items', type: 'T[]', required: true, description: 'The choices.' },
    { name: 'value', type: 'string', required: false, model: 'bind:value' },
    { name: 'open', type: 'boolean', required: false, default: 'false', model: 'bind:open' },
    { name: 'size', type: 'number', required: false, default: '2' },
    { name: 'footer', type: 'Snippet', required: false },
    { name: 'onpick', type: '(value: string) => void', required: false },
  ]);
  assert.deepEqual(part.inherits, [{ type: 'HTMLAttributes<HTMLDivElement>', from: 'svelte/elements' }]);
  assert.deepEqual(api.types, [{ name: 'Choice', description: 'One choice.', fields: [{ name: 'value', type: 'string', required: true, description: 'Its value.' }] }]);
  assert.deepEqual(api.texts, { via: 'i18n', keys: ['picker.label', 'picker.size.…'] });
  const page = apiPage({ title: 'Picker', description: 'A picker.', facts: [], api, i18n: 'message' });
  assert.match(page, /\| `value` \(`bind:value`\) \| `string` \|  \|  \|/);
  assert.match(page, /It reads the message keys `picker\.label`, `picker\.size\.…`\./);
});

test('examples: the blocks between markers, nested or naming several components, at the lines of the file', () => {
  const text = [
    'const a = 1;',
    '  {/* @bodyshell-example card avatar */}',
    '  <Card>',
    '    {/* @bodyshell-example avatar */}',
    '    <Avatar />',
    '    {/* @bodyshell-example-end */}',
    '  </Card>',
    '  {/* @bodyshell-example-end */}',
  ].join('\n');
  const found = examplesOf(text, 'gallery.tsx');
  assert.deepEqual(found.get('card'), [{ file: 'gallery.tsx', line: 3, code: '<Card>\n  <Avatar />\n</Card>' }]);
  assert.deepEqual(found.get('avatar').map((e) => [e.line, e.code]), [[5, '<Avatar />'], [3, '<Card>\n  <Avatar />\n</Card>']]);
  assert.throws(() => examplesOf('{/* @bodyshell-example card */}\n<Card />', 'x.tsx'), /never closed/);
  assert.throws(() => examplesOf('<Card />\n{/* @bodyshell-example-end */}', 'x.tsx'), /without a matching/);
  // Module markers, and the lines a project without their module drops, stay out of the example.
  const marked = ['{/* @bodyshell-example card */}', '{/* @bodyshell:if extra */}', '<Extra />', '{/* @bodyshell:end */}', '<Card />', '{/* @bodyshell-example-end */}'].join('\n');
  assert.equal(examplesOf(marked, 'x.tsx', keptLines(marked, new Set(['core']))).get('card')[0].code, '<Card />');
  // A generated project keeps the code and drops every marker line, the examples' included.
  assert.equal(applyMarkers(marked, new Set(['core', 'extra'])), ['<Extra />', '<Card />'].join('\n'));
});

test('check wants an example of each component once the manifest names its gallery; the registry publishes them', () => {
  const dir = tmp();
  cpSync(fixture, dir, { recursive: true });
  const manifestPath = join(dir, 'templates', 'demo', 'bodyshell.template.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  manifest.components.examples = ['src/gallery.ts'];
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  const gallery = join(dir, 'templates', 'demo', 'src', 'gallery.ts');
  const block = (names) => [`// @bodyshell-example ${names}`, "export { chatBox } from './ui/ChatBox';", '// @bodyshell-example-end', ''].join('\n');
  writeFileSync(gallery, block('chat-box'));
  assert.throws(() => run(['check', '--source', dir]), (e) => /"card" has no example/.test(e.stdout));
  writeFileSync(gallery, block('chat-box nothing'));
  assert.throws(() => run(['check', '--source', dir]), (e) => /an example names "nothing"/.test(e.stdout));
  writeFileSync(gallery, block('chat-box card'));
  run(['check', '--source', dir]);
  run(['registry', '--source', dir]);
  const item = JSON.parse(readFileSync(join(dir, 'registry', 'demo', 'card.json'), 'utf8'));
  assert.deepEqual(item.meta.examples, [{ file: 'src/gallery.ts', line: 2, code: "export { chatBox } from './ui/ChatBox';" }]);
  assert.match(readFileSync(join(dir, 'registry', 'demo', 'docs', 'card.md'), 'utf8'), /## Example\n\n```tsx\nexport \{ chatBox \} from '\.\/ui\/ChatBox';\n```\n\nFrom \[`templates\/demo\/src\/gallery\.ts`\]/);
  const shown = JSON.parse(run(['show', 'card', '--stack', 'demo', '--source', dir, '--json']));
  assert.equal(shown.examples.length, 1);
  rmSync(dir, { recursive: true, force: true });
});

test('check fails a windowed template that lacks a base component, by name or alias, or its example; add, show and list find a component by alias', () => {
  const dir = tmp();
  cpSync(fixture, dir, { recursive: true });
  const tpl = join(dir, 'templates', 'demo');
  const manifestPath = join(tpl, 'bodyshell.template.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const save = () => writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  const base = JSON.parse(readFileSync(join(here, '..', 'base-components.json'), 'utf8')).components.map((c) => c.name);
  const failing = () => {
    let out = '';
    assert.throws(() => run(['check', '--source', dir]), (e) => (out = e.stdout) !== undefined);
    return out;
  };
  const l8 = (out, what) => out.split('\n').find((l) => l.startsWith('  ✗ L8 ') && l.includes(what));
  const named = (line) => line.slice(line.lastIndexOf(': ') + 2).split(', ');
  const gallery = (names) => writeFileSync(join(tpl, 'src', 'gallery.ts'), names.map((n) => `// @bodyshell-example ${n}\nshow('${n}');\n// @bodyshell-example-end\n`).join(''));

  // The fixture is a terminal app, which has its own base (docs/tui-shell.md): no L8.
  assert.doesNotMatch(run(['check', '--source', dir]), /L8/);

  // Drawn in a browser, with a card and nothing else of the base, and no gallery file: the check fails.
  manifest.facets = { ...manifest.facets, platforms: ['web'], rendering: ['browser'] };
  save();
  let out = failing();
  assert.deepEqual(named(l8(out, 'not declared')), base.filter((n) => n !== 'card'));
  assert.match(l8(out, 'no example'), /"components\.examples" names no gallery file/);

  // chat-box answers to "list"; the others are listed by hand, as a native template does, each in its own file. The
  // gallery shows every one: the check passes.
  const others = base.filter((n) => !['card', 'list'].includes(n));
  mkdirSync(join(tpl, 'src', 'base'));
  for (const n of others) writeFileSync(join(tpl, 'src', 'base', `${n}.ts`), `// The ${n} of the base.\nexport {};\n`);
  manifest.components.items = { 'chat-box': { aliases: ['list'] }, ...Object.fromEntries(others.map((n) => [n, { files: [`src/base/${n}.ts`] }])) };
  manifest.components.examples = ['src/gallery.ts'];
  save();
  gallery(['chat-box', 'card', ...others]);
  assert.doesNotMatch(run(['check', '--source', dir]), /L8/);
  // A base component declared without its example: L5 fails it, L8 names it under both its names.
  gallery(['card', ...others]);
  out = failing();
  assert.match(out, /✗ L5 "chat-box" has no example/);
  assert.deepEqual(named(l8(out, 'no example')), ['list (chat-box)']);
  gallery(['chat-box', 'card', ...others]);
  // Without its alias, nothing answers to "list".
  delete manifest.components.items['chat-box'];
  save();
  assert.deepEqual(named(l8(failing(), 'not declared')), ['list']);
  manifest.components.items['chat-box'] = { aliases: ['list'] };
  save();

  // The alias finds the component: show, list --components, add.
  const shown = JSON.parse(run(['show', 'list', '--stack', 'demo', '--source', dir, '--json']));
  assert.deepEqual([shown.name, shown.aliases], ['chat-box', ['list']]);
  const listed = JSON.parse(run(['list', '--stack', 'demo', '--components', '--source', dir, '--json']));
  assert.deepEqual(listed.components.find((c) => c.name === 'chat-box').aliases, ['list']);
  assert.match(run(['list', '--stack', 'demo', '--components', '--source', dir]), /^chat-box .*\(or list\)$/m);
  run(['piece', '-s', 'demo', '-p', 'minimal', '--source', dir, '-y'], dir);
  assert.match(run(['add', 'list', '--source', dir], join(dir, 'piece')), /Added chat-box/);
  rmSync(dir, { recursive: true, force: true });
});

test("a component's aliases are other names: never its own, each once; the file's name only where it says more", () => {
  const dir = tmp();
  mkdirSync(join(dir, 'ui'));
  for (const f of ['confirm-dialog.ts', 'CodeBlock.ts', 'AppButton.ts', 'agent_activity.ts']) writeFileSync(join(dir, 'ui', f), '// A piece.\nexport {};\n');
  const items = { 'confirm-dialog': { aliases: ['confirm-dialog', 'ask', 'ask'] } };
  const catalog = loadCatalog({ stack: 't', modules: {}, components: { dir: 'ui', pattern: '*.ts', items } }, dir);
  assert.deepEqual(
    [...catalog.components.values()].map((c) => [c.name, c.aliases]),
    [['agent-activity', []], ['button', ['AppButton']], ['code-block', []], ['confirm-dialog', ['ask']]],
  );
  assert.equal(catalog.find('ask').name, 'confirm-dialog');
  rmSync(dir, { recursive: true, force: true });
});

test('verify: the checks of the project, recorded for its modules, all run and reported', () => {
  const src = tmp();
  cpSync(fixture, src, { recursive: true });
  const manifestPath = join(src, 'templates', 'demo', 'bodyshell.template.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  manifest.verify = ['node -e "process.exit(0)"', { text: 'node -e "process.exit(3)"', when: 'agents' }];
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  const parent = tmp();
  const app = join(parent, 'app');
  run([app, '--stack', 'demo', '--profile', 'agent', '--source', src, '--no-git', '-y']);
  const record = JSON.parse(readFileSync(join(app, 'bodyshell.json'), 'utf8'));
  assert.deepEqual(record.verify, ['node -e "process.exit(0)"', 'node -e "process.exit(3)"']);
  // Every check runs, even after one fails, and the run fails.
  let report;
  assert.throws(() => run(['verify', '--json'], app), (e) => (report = JSON.parse(e.stdout)) !== undefined);
  assert.equal(report.ok, false);
  assert.deepEqual(report.steps.map((s) => [s.command, s.ok, s.exitCode]), [
    ['node -e "process.exit(0)"', true, 0],
    ['node -e "process.exit(3)"', false, 3],
  ]);
  // Without the agents module, the second check is not the project's.
  const lean = join(parent, 'lean');
  run([lean, '--stack', 'demo', '--profile', 'minimal', '--source', src, '--no-git', '-y']);
  const passed = JSON.parse(run(['verify', '--json'], lean));
  assert.deepEqual([passed.ok, passed.steps.length], [true, 1]);
  // A project made before bodyshell.json recorded them takes them from its template.
  const leanRecord = JSON.parse(readFileSync(join(lean, 'bodyshell.json'), 'utf8'));
  delete leanRecord.verify;
  writeFileSync(join(lean, 'bodyshell.json'), JSON.stringify(leanRecord));
  assert.equal(JSON.parse(run(['verify', '--json', '--source', src], lean)).steps.length, 1);
  assert.throws(() => run(['verify'], parent), /No bodyshell\.json here/);
  rmSync(src, { recursive: true, force: true });
  rmSync(parent, { recursive: true, force: true });
});

test("add keeps the project's checks in step with its modules, and an older record as it is", () => {
  const src = tmp();
  cpSync(fixture, src, { recursive: true });
  const manifestPath = join(src, 'templates', 'demo', 'bodyshell.template.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  manifest.verify = ['node -e "0"', { text: 'node -e "1"', when: 'agents' }];
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  const dir = tmp();
  run(['grow', '-s', 'demo', '-p', 'minimal', '--source', src, '-y'], dir);
  const grow = join(dir, 'grow');
  run(['add', 'agents', '--source', src], grow);
  assert.deepEqual(JSON.parse(readFileSync(join(grow, 'bodyshell.json'), 'utf8')).verify, ['node -e "0"', 'node -e "1"']);
  // A record written before the checks were recorded: the patch still applies, and the record keeps its shape.
  run(['old', '-s', 'demo', '-p', 'minimal', '--source', src, '-y'], dir);
  const old = join(dir, 'old');
  const record = JSON.parse(readFileSync(join(old, 'bodyshell.json'), 'utf8'));
  delete record.verify;
  writeFileSync(join(old, 'bodyshell.json'), JSON.stringify(record, null, 2) + '\n');
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qam', 'older record'], { cwd: old });
  run(['add', 'agents', '--source', src], old);
  const after = JSON.parse(readFileSync(join(old, 'bodyshell.json'), 'utf8'));
  assert.deepEqual([after.modules.includes('agents'), after.verify], [true, undefined]);
  rmSync(src, { recursive: true, force: true });
  rmSync(dir, { recursive: true, force: true });
});

test('colours as the themes write them, and their contrast', () => {
  assert.equal(toHex(parseColor('oklch(0.995 0.001 270)')), '#fdfdfe');
  assert.equal(toHex(parseColor('220 14% 96%')), '#f3f4f6');
  assert.equal(toHex(parseColor('hsl(220, 14%, 96%)')), '#f3f4f6');
  assert.equal(toHex(parseColor('#16000000', { argb: true })), '#00000016');
  assert.equal(toHex(parseColor('#ffffff12')), '#ffffff12');
  assert.equal(toHex(parseColor('rgb(255 0 0 / 50%)')), '#ff000080');
  assert.equal(parseColor('color-mix(in oklch, red, blue)'), null);
  assert.equal(Math.round(contrast(parseColor('#000'), parseColor('#fff'))), 21);
});

/** The contract of a theme file written in a new folder: its tokens by name, with their light and dark hex, its pairs and its page. */
function contractOf(file, text, tokens) {
  const dir = tmp();
  writeFileSync(join(dir, file), text);
  const { json, report, page } = buildContract({ stack: 'demo', tokens: { file, ...tokens } }, dir);
  rmSync(dir, { recursive: true, force: true });
  const contract = JSON.parse(json);
  const colors = Object.values(contract.color).map((c) => [c.$extensions['dev.bodyshell'].name, c.$value.hex, c.$extensions['dev.bodyshell'].dark.value?.hex]);
  return { colors, report, contract, page };
}

test('contrast just below either threshold cannot round up to a better grade', () => {
  const { report } = contractOf('theme.css', [
    ':root {', '  --bg: #ffffff;', '  --text: #808bfb;', '}',
    '.dark {', '  --bg: #ffffff;', '  --text: #8056fd;', '}',
  ].join('\n'), { format: 'css', light: ':root', dark: '.dark', pairs: [['--text', '--bg']] });
  const { failures, warnings } = judge(report);
  assert.equal(failures.length, 1);
  assert.match(failures[0], /light/);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /dark/);
});

test('contrast of the edges of the controls and of the badges, beside the pairs', () => {
  const css = [
    ':root {', '  --bg: #ffffff;', '  --field: #f0f0f0;', '  --edge: #8a8a8a;', '  --faint: #00000024;', '  --danger: #b9412f;', '}',
    '.dark {', '  --bg: #000000;', '  --field: #181818;', '  --edge: #6a6a6a;', '  --faint: #ffffff24;', '  --danger: #ff8f7a;', '}',
  ].join('\n');
  const pairs = [['--danger', '--bg']];
  const theme = { format: 'css', light: ':root', dark: '.dark', pairs };
  const more = { edges: [['--edge', '--bg'], ['--faint', '--bg'], ['--faint', '--bg', '--field']], badges: [['--danger', '--bg']], wash: 0.16 };
  const { report, page, contract } = contractOf('theme.css', css, { ...theme, ...more });
  assert.deepEqual(report, [
    { text: '--danger', on: '--bg', light: 5.44, dark: 9.46 },
    { text: '--edge', on: '--bg', kind: 'edge', light: 3.45, dark: 3.88 },
    { text: '--faint', on: '--bg', kind: 'edge', light: 1.38, dark: 1.35 },
    // (the same edge over the fill of its control)
    { text: '--faint', on: '--bg', kind: 'edge', light: 1.57, dark: 1.81 },
    // (the same ink as the pair's, over a wash of itself)
    { text: '--danger', on: '--bg', kind: 'badge', light: 4.31, dark: 7.73 },
  ]);
  // An edge has to reach 3:1 and is not held to a text's 4.5:1; a badge is.
  const { failures, warnings } = judge(report);
  assert.deepEqual(failures, ['1.38', '1.35', '1.57', '1.81'].map((r, i) => `--faint (edge) on --bg (${i % 2 ? 'dark' : 'light'}): ${r}:1, below 3:1`));
  assert.deepEqual(warnings, ['--danger (badge) on --bg (light): 4.31:1, below 4.5:1']);
  assert.match(page, /## Edges of the controls[\s\S]*\| `--edge` \| `--bg` \|/);
  assert.match(page, /## Badges[\s\S]*over 16 % of the same colour[\s\S]*\| `--danger` \| `--bg` \|/);
  assert.deepEqual(contract.$extensions['dev.bodyshell'].theme.edges, more.edges, 'a project carries them for verify');
  assert.doesNotMatch(contractOf('theme.css', css, theme).page, /Edges of the controls|Badges/);
  assert.throws(() => contractOf('theme.css', css, { ...theme, badges: more.badges }), /"badges" needs "wash"/);
});

test('tokens: Dart constants, as a Flutter theme writes them', () => {
  const dart = [
    'abstract final class AppColors {',
    '  static const ColorScheme light = ColorScheme(',
    '    brightness: Brightness.light,',
    '    primary: Color(0xFF3541BB),',
    '    onPrimary: Color(0xFFFFFFFF),',
    '  );',
    '  static const ColorScheme dark = ColorScheme(brightness: Brightness.dark, primary: Color(0xFFBDC2FF), onPrimary: Color(0xFF07159D));',
    '}',
    'class StatusColors {',
    '  static const StatusColors light = StatusColors(success: Color(0xFF1B6B3A), warning: Color(0x801B6B3A));',
    '  static const StatusColors dark = StatusColors(success: Color(0xFF7FD99A), warning: Color(0xFFFFB95C));',
    '  // Not a mode: left out.',
    '  static const StatusColors lighter = StatusColors(success: Color(0xFF000000), warning: Color(0xFF000000));',
    '}',
  ].join('\n');
  const { colors, report, contract } = contractOf('theme.dart', dart, { format: 'dart', pairs: [['onPrimary', 'primary']] });
  assert.deepEqual(colors, [
    ['primary', '#3541bb', '#bdc2ff'],
    ['onPrimary', '#ffffff', '#07159d'],
    ['success', '#1b6b3a', '#7fd99a'],
    ['warning', '#1b6b3a', '#ffb95c'],
  ]);
  assert.equal(contract.color.warning.$value.alpha, 0.502);
  assert.equal(report[0].light, 8);
});

test('tokens: WinUI XAML, with theme references, attributes in any order and a high-contrast dictionary left out', () => {
  const xaml = [
    '<ResourceDictionary>',
    '  <ResourceDictionary.ThemeDictionaries>',
    '    <ResourceDictionary x:Key="Default">',
    '      <Color x:Key="Critical">#FF99A4</Color>',
    '      <SolidColorBrush x:Key="Danger" Color="{ThemeResource Critical}" />',
    '      <SolidColorBrush x:Key="DangerOver" Opacity="0.5" Color="{ThemeResource Critical}" />',
    '      <SolidColorBrush x:Key="Fill" Color="{ThemeResource AccentDark}" />',
    '    </ResourceDictionary>',
    '    <ResourceDictionary x:Key="Light">',
    '      <Color x:Key="Critical">#C42B1C</Color>',
    '      <SolidColorBrush x:Key="Danger" Color="{ThemeResource Critical}" />',
    '      <SolidColorBrush x:Key="DangerOver" Opacity="0.5" Color="{ThemeResource Critical}" />',
    '      <SolidColorBrush x:Key="Fill" Color="{ThemeResource AccentDark}" />',
    '    </ResourceDictionary>',
    '    <ResourceDictionary x:Key="HighContrast">',
    '      <SolidColorBrush x:Key="Danger" Color="{ThemeResource SystemColorButtonFaceColor}" />',
    '    </ResourceDictionary>',
    '  </ResourceDictionary.ThemeDictionaries>',
    '  <Color x:Key="AccentDark">#005FB8</Color>',
    '</ResourceDictionary>',
  ].join('\n');
  const { colors, contract } = contractOf('App.xaml', xaml, { format: 'axaml', light: 'Light', dark: 'Default' });
  assert.deepEqual(colors, [
    ['Critical', '#c42b1c', '#ff99a4'],
    ['Danger', '#c42b1c', '#ff99a4'],
    ['DangerOver', '#c42b1c', '#ff99a4'],
    ['Fill', '#005fb8', '#005fb8'],
    ['AccentDark', '#005fb8', '#005fb8'],
  ]);
  assert.equal(contract.color.DangerOver.$value.alpha, 0.5);
});

test('tokens: the contract of a template, and the contrast verify checks in a project', () => {
  const src = tmp();
  cpSync(fixture, src, { recursive: true });
  const template = join(src, 'templates', 'demo');
  writeFileSync(join(template, 'src', 'theme.css'), ':root {\n  --bg: #ffffff;\n  --text: #111111;\n  --accent: #3355dd;\n  --on-accent: #ffffff;\n}\n\n.dark {\n  --bg: #111111;\n  --text: #eeeeee;\n}\n');
  const manifestPath = join(template, 'bodyshell.template.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  manifest.tokens = {
    format: 'css',
    file: 'src/theme.css',
    light: ':root',
    dark: '.dark',
    common: { background: '--bg', text: '--text', accent: '--accent' },
    roles: { '--bg': 'Background', '--text': 'Text', '--accent': 'Accent', '--on-accent': 'Text on the accent' },
    pairs: [['--text', '--bg'], ['--on-accent', '--accent']],
  };
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  assert.match(run(['tokens', '--source', src]), /demo: 4 tokens, 2 pairs written/);
  const contract = JSON.parse(readFileSync(join(template, 'tokens.json'), 'utf8'));
  assert.deepEqual(contract.color.bg.$value.hex, '#ffffff');
  assert.deepEqual(contract.color.bg.$extensions['dev.bodyshell'].dark.value.hex, '#111111');
  assert.match(readFileSync(join(template, 'docs', 'tokens.md'), 'utf8'), /\| `--on-accent` \| `--accent` \| [\d.]+:1 \| [\d.]+:1 \|/);
  assert.match(run(['tokens', '--source', src, '--check']), /up to date/);
  // A project keeps the contract and checks its own theme with verify.
  const parent = tmp();
  const app = join(parent, 'app');
  run([app, '--stack', 'demo', '--profile', 'minimal', '--source', src, '--no-git', '-y']);
  const passed = JSON.parse(run(['verify', '--json'], app));
  assert.deepEqual(passed.steps.map((s) => [s.command, s.ok]), [['contrast of the pairs in tokens.json', true]]);
  writeFileSync(join(app, 'src', 'theme.css'), readFileSync(join(app, 'src', 'theme.css'), 'utf8').replace('--accent: #3355dd', '--accent: #eeeeff'));
  let failed;
  assert.throws(() => run(['verify', '--json'], app), (e) => (failed = JSON.parse(e.stdout)) !== undefined);
  assert.equal(failed.ok, false);
  assert.match(failed.steps[0].output, /--on-accent on --accent \(light\): [\d.]+:1, below 3:1/);
  rmSync(src, { recursive: true, force: true });
  rmSync(parent, { recursive: true, force: true });
});

test('check wants the notes for coding agents in every project, named after the app', () => {
  const src = tmp();
  cpSync(fixture, src, { recursive: true });
  const template = join(src, 'templates', 'demo');
  writeFileSync(join(template, 'AGENTS.project.md'), '# Demo App\n\nNotes for coding agents.\n<!-- @bodyshell:if agents -->\n- The chat: `src/agents/`.\n<!-- @bodyshell:end -->\n');
  writeFileSync(join(template, 'CLAUDE.project.md'), '@AGENTS.md\n');
  const manifestPath = join(template, 'bodyshell.template.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  manifest.identity.renames.push({ from: 'AGENTS.project.md', to: 'AGENTS.md' }, { from: 'CLAUDE.project.md', to: 'CLAUDE.md' });
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  run(['check', '--source', src]);
  const parent = tmp();
  run([join(parent, 'notes-app'), '--stack', 'demo', '--profile', 'minimal', '--source', src, '--no-git', '-y']);
  const notes = readFileSync(join(parent, 'notes-app', 'AGENTS.md'), 'utf8');
  assert.match(notes, /^# Notes App\n\nNotes for coding agents\.\n$/);
  assert.equal(readFileSync(join(parent, 'notes-app', 'CLAUDE.md'), 'utf8'), '@AGENTS.md\n');
  assert.ok(!existsSync(join(parent, 'notes-app', 'AGENTS.project.md')));
  // Left out of the identity's files, the notes would keep the template's name.
  manifest.identity.include = ['package.json'];
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  assert.throws(() => run(['check', '--source', src]), (e) => /AGENTS\.md still says "Demo App"/.test(e.stdout));
  rmSync(src, { recursive: true, force: true });
  rmSync(parent, { recursive: true, force: true });
});

test('show: the page of a component, its JSON, or what the catalog says without a registry', () => {
  const dir = tmp();
  cpSync(fixture, dir, { recursive: true });
  run(['registry', '--source', dir]);
  assert.match(run(['show', 'chat-box', '--stack', 'demo', '--source', dir]), /^# Chat box\n/);
  const json = JSON.parse(run(['show', 'ChatBox', '--stack', 'demo', '--source', dir, '--json']));
  assert.equal(json.name, 'chat-box');
  assert.deepEqual(json.requires, ['card']);
  assert.deepEqual(json.api, { parts: [] });
  assert.match(run(['show', 'chat-box', '--stack', 'demo', '--source', fixture]), /No API page/);
  assert.throws(() => run(['show', 'nothing', '--stack', 'demo', '--source', dir]), /No component "nothing"/);
  rmSync(dir, { recursive: true, force: true });
});

test('check passes on the fixture', () => {
  const out = run(['check', '--source', fixture]);
  assert.match(out, /✓ agent/);
});

test('check names each item of the checklist that an incomplete template misses', () => {
  const dir = tmp();
  cpSync(fixture, dir, { recursive: true });
  const tpl = join(dir, 'templates', 'demo');
  const manifestPath = join(tpl, 'bodyshell.template.json');
  const m = JSON.parse(readFileSync(manifestPath, 'utf8'));
  m.description = ''; // E1
  delete m.requirements; // E1
  m.modules.core.required = false; // E2
  delete m.modules.controls.title; // E2
  m.defaultProfile = 'minimal';
  delete m.profiles.full; // E3
  m.modules.controls.files.push('src/nope.ts'); // E4
  m.modules.agents.npm.push('not-a-package'); // E5
  delete m.install; // E6
  delete m.next; // E6
  delete m.modules.gallery; // B4, and F1: src/main.ts still names it in a marker
  m.identity.tokens = m.identity.tokens.filter((t) => t.replace !== '{name}'); // G1
  m.identity.include = ['**/*.md']; // G5: THIRD_PARTY_NOTICES.md would be rewritten
  m.facets = { ...m.facets, maturity: 'stable', desktopShell: 'tauri' }; // L1; L2, L3 and L4 become failures
  m.facets = { ...m.facets, platforms: ['web'], rendering: ['browser'] }; // L8: a windowed template without the base
  writeFileSync(manifestPath, JSON.stringify(m, null, 2));
  writeFileSync(join(tpl, 'README.md'), readFileSync(join(tpl, 'README.md'), 'utf8').replace('## Theme', '## Colours')); // H1
  rmSync(join(tpl, 'LICENSE')); // H3
  const card = join(tpl, 'src', 'ui', 'card.ts');
  writeFileSync(card, readFileSync(card, 'utf8').replace(/^(\/\/[^\n]*\n)+/, '')); // L6
  // The repository around it: no CI job (J1), no row in the two READMEs' tables (K1, K2).
  mkdirSync(join(dir, '.github', 'workflows'), { recursive: true });
  writeFileSync(join(dir, '.github', 'workflows', 'templates.yml'), 'jobs:\n  other:\n    runs-on: ubuntu-latest\n');
  writeFileSync(join(dir, 'README.md'), '# Repo\n\n## Templates\n\n| Stack | Template |\n| --- | --- |\n| `other` | Other |\n');
  mkdirSync(join(dir, 'packages', 'create-bodyshell'), { recursive: true });
  writeFileSync(join(dir, 'packages', 'create-bodyshell', 'README.md'), '# Tool\n\n## Stacks and profiles\n\n| Stack | What it is |\n| --- | --- |\n');

  let out = '';
  assert.throws(() => run(['check', '--source', dir]), (e) => (out = e.stdout) !== undefined);
  const named = (mark) => new Set([...out.matchAll(new RegExp(`^ {2}${mark} ([A-L]\\d+) `, 'gm'))].map((x) => x[1]));
  const failed = named('✗');
  for (const item of ['E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'B4', 'F1', 'G1', 'G5', 'H1', 'H3', 'K1', 'K2', 'L1', 'L2', 'L3', 'L4', 'L6', 'L8']) {
    assert.ok(failed.has(item), `check names ${item}:\n${out}`);
  }
  assert.deepEqual([...named('!')].sort(), ['J1', 'L5']);
  assert.match(out, /✗ H1 README\.md has no "Theme" section/);
  assert.match(out, /✗ G5 identity\.include rewrites THIRD_PARTY_NOTICES\.md/);
  rmSync(dir, { recursive: true, force: true });
});

test('check wants the facets, and a stable template its checks, its tokens and its notes; docs writes the table of stacks', () => {
  const dir = tmp();
  cpSync(fixture, dir, { recursive: true });
  const manifestPath = join(dir, 'templates', 'demo', 'bodyshell.template.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const { facets } = manifest;
  delete manifest.facets;
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  assert.throws(() => run(['check', '--source', dir]), (e) => /✗ L1 no facets/.test(e.stdout));
  writeFileSync(manifestPath, JSON.stringify({ ...manifest, facets: { ...facets, maturity: 'stable' } }, null, 2));
  assert.throws(
    () => run(['check', '--source', dir]),
    (e) => ['L2 no "verify"', 'L3 no "tokens"', 'L4 no AGENTS.project.md'].every((s) => e.stdout.includes(`✗ ${s}`) && /a stable template has it/.test(e.stdout)),
  );
  writeFileSync(manifestPath, JSON.stringify({ ...manifest, facets: { ...facets, rendering: ['flat'] } }, null, 2));
  assert.throws(() => run(['list', '--source', dir]), /facets: rendering: "flat" is none of browser, webview, native, terminal/);

  // The README's table, between its two marker lines; --check compares, and fails once a facet changes.
  writeFileSync(manifestPath, JSON.stringify({ ...manifest, facets }, null, 2));
  writeFileSync(join(dir, 'README.md'), '# Demo\n\n<!-- create-bodyshell docs: stacks -->\n<!-- /create-bodyshell docs: stacks -->\n\nThe end.\n');
  assert.throws(() => run(['docs', '--source', dir, '--check']), (e) => /out of date/.test(e.stdout));
  run(['docs', '--source', dir]);
  const readme = readFileSync(join(dir, 'README.md'), 'utf8');
  assert.match(readme, /\| `demo` \| Linux \| TypeScript \| terminal \| — \| yes, and in any shadcn project \| experimental \|\n<!-- \/create-bodyshell docs: stacks -->\n\nThe end\.\n$/);
  assert.match(run(['docs', '--source', dir, '--check']), /matches the manifests/);
  writeFileSync(manifestPath, JSON.stringify({ ...manifest, facets: { ...facets, languages: ['JavaScript'] } }, null, 2));
  assert.throws(() => run(['docs', '--source', dir, '--check']), (e) => /out of date/.test(e.stdout));
  writeFileSync(join(dir, 'README.md'), '# Demo\n');
  assert.throws(() => run(['docs', '--source', dir]), (e) => /no table of stacks/.test(e.stdout));
  rmSync(dir, { recursive: true, force: true });
});

test('docs writes every generated part where its file has the marker lines: the errors, the needs, the profiles', () => {
  const dir = tmp();
  cpSync(fixture, dir, { recursive: true });
  writeFileSync(join(dir, 'README.md'), '# Demo\n\n<!-- create-bodyshell docs: stacks -->\n<!-- /create-bodyshell docs: stacks -->\n');
  const skill = join(dir, 'skills', 'bodyshell', 'references');
  mkdirSync(skill, { recursive: true });
  const part = (name) => `<!-- create-bodyshell docs: ${name} -->\n<!-- /create-bodyshell docs: ${name} -->\n`;
  writeFileSync(join(skill, 'troubleshooting.md'), `# Errors\n\n${part('errors')}`);
  writeFileSync(join(skill, 'choose-stack.md'), `# Stacks\n\n${part('needs')}\n${part('stacks')}\n${part('pros-and-cons')}`);
  writeFileSync(join(skill, 'create.md'), `# Create\n\n${part('profiles')}\n${part('commands')}`);
  writeFileSync(join(skill, 'components.md'), '# Components\n\nNo marker lines.\n');
  assert.throws(() => run(['docs', '--source', dir]), (e) => /components\.md: no "components" part/.test(e.stdout));
  writeFileSync(join(skill, 'components.md'), `# Components\n\n${part('components')}`);
  run(['docs', '--source', dir]);
  assert.match(readFileSync(join(skill, 'troubleshooting.md'), 'utf8'), /\| `E_UNKNOWN_NEED` \| `recommend`: a need it does not understand \| /);
  assert.match(readFileSync(join(skill, 'choose-stack.md'), 'utf8'), /\| `agent-ui` \| ready-made AI agent components \| `agent`, `agents`, `ai`, `chat` \|/);
  assert.match(readFileSync(join(skill, 'create.md'), 'utf8'), /\| `demo` \| `full` \(default\) \| core, controls, agents, gallery \|/);
  assert.match(readFileSync(join(skill, 'components.md'), 'utf8'), /### demo\n\n\| Component \| Module \| What it is \|[\s\S]*\| `chat-box` \| agents \| A chat box/);
  assert.match(run(['docs', '--source', dir, '--check']), /components\.md: matches the manifests/);
  rmSync(dir, { recursive: true, force: true });
});

test('the bodyshell skill: its front matter, references that exist, and every generated part in place', () => {
  const root = join(here, '..', '..', '..', 'skills', 'bodyshell');
  const text = readFileSync(join(root, 'SKILL.md'), 'utf8');
  const front = /^---\n([\s\S]*?)\n---\n/.exec(text.replace(/\r\n/g, '\n'))?.[1] ?? '';
  assert.match(front, /^name: bodyshell$/m);
  const description = /^description: (.+)$/m.exec(front)?.[1] ?? '';
  assert.ok(description.length > 100 && description.length <= 1024, 'a description an agent can match, within the 1024 characters of the format');
  assert.doesNotMatch(description, /: /, 'no colon followed by a space, which YAML would read as a key');
  const links = [...text.matchAll(/\]\((references\/[^)]+\.md)\)/g)].map((x) => x[1]);
  assert.deepEqual([...new Set(links)].sort(), ['choose-stack', 'components', 'create', 'customize', 'extend', 'troubleshooting'].map((n) => `references/${n}.md`));
  for (const link of links) assert.ok(existsSync(join(root, link)), link);
  assert.ok(text.split('\n').length < 80, 'SKILL.md stays short: the references hold the rest');
  // Distributed by the Claude Code marketplace of the repository, and found by "npx skills add" in skills/: this one
  // skill, not the one gpui-ce's projects carry (templates/gpui-ce/skills/), which is in no folder either looks in.
  const repoRoot = join(root, '..', '..');
  const marketplace = JSON.parse(readFileSync(join(repoRoot, '.claude-plugin', 'marketplace.json'), 'utf8'));
  assert.deepEqual(marketplace.plugins.map((p) => [p.name, p.source]), [['bodyshell', './skills/bodyshell']]);
  const plugin = JSON.parse(readFileSync(join(root, '.claude-plugin', 'plugin.json'), 'utf8'));
  assert.deepEqual([plugin.name, plugin.skills], ['bodyshell', ['./']]);
  const skillsIn = (dir) => (existsSync(dir) ? readdirSync(dir, { recursive: true }).filter((f) => String(f).endsWith('SKILL.md')).map((f) => String(f).replaceAll('\\', '/')) : []);
  assert.deepEqual(skillsIn(join(repoRoot, 'skills')), ['bodyshell/SKILL.md']);
  for (const container of ['.claude/skills', '.agents/skills']) assert.deepEqual(skillsIn(join(repoRoot, container)), [], container);
  assert.ok(!existsSync(join(repoRoot, 'SKILL.md')), 'no SKILL.md at the root, which would make the whole repository one skill');
  for (const [file, parts] of Object.entries({ 'choose-stack': ['needs', 'stacks', 'pros-and-cons'], create: ['profiles', 'commands'], components: ['components'], troubleshooting: ['errors'] })) {
    const ref = readFileSync(join(root, 'references', `${file}.md`), 'utf8');
    for (const p of parts) assert.ok(ref.includes(`<!-- create-bodyshell docs: ${p} -->`) && ref.includes(`<!-- /create-bodyshell docs: ${p} -->`), `${file}.md: ${p}`);
  }
});

test('check refuses a component without a description, or with one cut short', () => {
  const dir = tmp();
  cpSync(fixture, dir, { recursive: true });
  const card = join(dir, 'templates', 'demo', 'src', 'ui', 'card.ts');
  const body = readFileSync(card, 'utf8').replace(/^(\/\/[^\n]*\n)+/, '');
  writeFileSync(card, body);
  assert.throws(() => run(['check', '--source', dir]), (e) => /"card" has no description/.test(e.stdout));
  writeFileSync(card, `// ${'A card that says a great deal, '.repeat(8)}and never stops.\n${body}`);
  assert.throws(() => run(['check', '--source', dir]), (e) => /description of "card" is cut/.test(e.stdout));
  rmSync(dir, { recursive: true, force: true });
});

test('refuses a non-empty folder', () => {
  const dir = tmp();
  assert.throws(() => run([here, '-s', 'demo', '--source', fixture, '-y'], dir), /not empty/);
  rmSync(dir, { recursive: true, force: true });
});

/** Writes files into a new temporary folder: { 'path/in/it': 'text' }. */
function folderWith(files) {
  const dir = tmp();
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  return dir;
}

test('svelte components: their imports, with or without the extension, and their description', () => {
  const dir = folderWith({
    'src/ui/Card.svelte': [
      '<script lang="ts" module>',
      '  export interface Item { id: string }',
      '</script>',
      '',
      '<script lang="ts">',
      '  // A card with a title.',
      "  import { Avatar } from 'bits-ui'",
      "  import Badge from './Badge'",
      "  import { format } from './lib/format'",
      "  import { count } from './lib/count.svelte'",
      '</script>',
    ].join('\n'),
    'src/ui/Badge.svelte': '<script lang="ts">\n  // A badge.\n  import Card from \'./Card.svelte\'\n</script>\n',
    'src/ui/lib/format.ts': 'export const format = 1\n',
    'src/ui/lib/count.svelte.ts': 'export const count = 1\n',
  });
  const manifest = { stack: 'demo', modules: { core: { required: true } }, components: { dir: 'src/ui', pattern: '*.svelte' } };
  const catalog = loadCatalog(manifest, dir);
  const card = catalog.components.get('card');
  assert.equal(card.description, 'A card with a title.');
  assert.deepEqual(card.requires, ['badge']);
  assert.deepEqual(card.npm, ['bits-ui']);
  assert.deepEqual(card.files, ['src/ui/Card.svelte', 'src/ui/lib/count.svelte.ts', 'src/ui/lib/format.ts']);
  assert.deepEqual(catalog.components.get('badge').requires, ['card']);
  rmSync(dir, { recursive: true, force: true });
});

test('vue components: the comment that opens the script, whatever its attributes, or the file', () => {
  const dir = folderWith({
    'src/ui/DataTable.vue': "<script setup lang=\"ts\" generic=\"Row extends Record<string, unknown>\">\n// A table of rows.\nimport { ref } from 'vue'\n</script>\n",
    'src/ui/KbdKey.vue': '<!-- A key of the keyboard. -->\n<template><kbd><slot /></kbd></template>\n',
  });
  const manifest = { stack: 'demo', modules: { core: { required: true } }, components: { dir: 'src/ui', pattern: '*.vue' } };
  const catalog = loadCatalog(manifest, dir);
  assert.equal(catalog.components.get('data-table').description, 'A table of rows.');
  assert.equal(catalog.components.get('kbd-key').description, 'A key of the keyboard.');
  rmSync(dir, { recursive: true, force: true });
});

test('a description keeps whole sentences, even a short first one', () => {
  const long = 'A click or the arrow keys pick the rating, Home and End go to none and to all, a digit key jumps to it';
  assert.equal(leadingComment(`// A rating out of a few stars. ${long}, ${long}.\nimport x from 'y'`), 'A rating out of a few stars.');
  assert.match(leadingComment(`// ${long}, ${long}, ${long}.`), /…$/);
});

test('the working folders of a Python project are never copied', () => {
  const dir = folderWith({
    'src/app/__init__.py': '',
    'src/app/__pycache__/__init__.cpython-314.pyc': 'cache\n',
    '.venv/pyvenv.cfg': 'home = python\n',
    '.pytest_cache/README.md': 'cache\n',
  });
  const target = join(tmp(), 'copy');
  copyTemplate(dir, target, { modules: {} });
  assert.ok(existsSync(join(target, 'src/app/__init__.py')));
  assert.ok(!existsSync(join(target, 'src/app/__pycache__')));
  assert.ok(!existsSync(join(target, '.venv')));
  assert.ok(!existsSync(join(target, '.pytest_cache')));
  rmSync(dir, { recursive: true, force: true });
  rmSync(dirname(target), { recursive: true, force: true });
});

test('the app packages of a WinUI build are never copied', () => {
  const dir = folderWith({
    'src/App.xaml': '<Application />\n',
    'src/AppPackages/App_1.0.0.0_Test/App.msix': 'package\n',
    'BundleArtifacts/x64.txt': 'bundle\n',
  });
  const target = join(tmp(), 'copy');
  copyTemplate(dir, target, { modules: {} });
  assert.ok(existsSync(join(target, 'src/App.xaml')));
  assert.ok(!existsSync(join(target, 'src/AppPackages')));
  assert.ok(!existsSync(join(target, 'BundleArtifacts')));
  rmSync(dir, { recursive: true, force: true });
  rmSync(dirname(target), { recursive: true, force: true });
});
