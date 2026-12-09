// Native components: blocks marked by component in shared files, the crates a component declares, the native
// registry and its installer. The fixture template "kit" stands for a Rust toolkit (gpui-ce's shape).

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { validator } from './schema.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const fixture = join(here, 'fixture-native');
const cli = join(here, '..', 'dist', 'cli.js');

const run = (args, cwd) => execFileSync(process.execPath, [cli, ...args], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const tmp = () => mkdtempSync(join(tmpdir(), 'ca-native-'));
const read = (...parts) => readFileSync(join(...parts), 'utf8');

/** A copy of the fixture repository, to change without touching the original. */
function copyFixture() {
  const dir = tmp();
  cpSync(fixture, dir, { recursive: true });
  return dir;
}

test('a module keeps the blocks of all its components', () => {
  const dir = tmp();
  run(['full', '-s', 'kit', '-p', 'full', '--source', fixture, '--no-git', '-y'], dir);
  const target = join(dir, 'full');
  const mods = read(target, 'src/controls/mod.rs');
  for (const name of ['button', 'slider', 'stepper']) assert.match(mods, new RegExp(`^pub mod ${name};$`, 'm'));
  assert.doesNotMatch(mods, /@bodyshell/);
  assert.match(read(target, 'Cargo.toml'), /^num-traits = /m);
  assert.match(read(target, 'locales/fr.toml'), /"Step" = "Pas"/);
  run(['minimal', '-s', 'kit', '-p', 'minimal', '--source', fixture, '--no-git', '-y'], dir);
  const minimal = join(dir, 'minimal');
  assert.doesNotMatch(read(minimal, 'src/controls/mod.rs'), /pub mod/);
  assert.doesNotMatch(read(minimal, 'Cargo.toml'), /num-traits/);
  assert.doesNotMatch(read(minimal, 'locales/fr.toml'), /Volume|Press|Step/);
  rmSync(dir, { recursive: true, force: true });
});

test('add a native component: its file, its registration line, its crate, its French texts', () => {
  const dir = tmp();
  run(['app', '-s', 'kit', '-p', 'minimal', '--source', fixture, '-y'], dir);
  const target = join(dir, 'app');
  assert.match(run(['add', 'slider', '--source', fixture], target), /Added slider/);
  assert.ok(existsSync(join(target, 'src/controls/slider.rs')));
  assert.ok(!existsSync(join(target, 'src/controls/button.rs')));
  const mods = read(target, 'src/controls/mod.rs');
  assert.match(mods, /^pub mod slider;$/m);
  assert.doesNotMatch(mods, /button|stepper/);
  assert.match(read(target, 'Cargo.toml'), /^num-traits = \{ version = "0.2"/m);
  const fr = read(target, 'locales/fr.toml');
  assert.match(fr, /"Volume" = "Volume"/);
  assert.match(fr, /"Settings" = "Réglages"/);
  assert.doesNotMatch(fr, /Press|Step/);
  assert.deepEqual(JSON.parse(read(target, 'bodyshell.json')).components, ['slider']);

  // A component that needs another brings it, with the other's lines.
  execFileSync('git', ['add', '-A'], { cwd: target });
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '-m', 'slider'], { cwd: target });
  assert.match(run(['add', 'stepper', '--source', fixture], target), /Added stepper \(with button\)/);
  const after = read(target, 'src/controls/mod.rs');
  assert.deepEqual([...after.matchAll(/^pub mod (\w+);$/gm)].map((m) => m[1]), ['button', 'slider', 'stepper']);
  assert.match(read(target, 'locales/fr.toml'), /"Press" = "Appuyer"[\s\S]*"Step" = "Pas"/);

  // The module folds them in without repeating a line.
  execFileSync('git', ['add', '-A'], { cwd: target });
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '-m', 'stepper'], { cwd: target });
  run(['add', 'controls', '--source', fixture], target);
  assert.equal([...read(target, 'src/controls/mod.rs').matchAll(/^pub mod /gm)].length, 3);
  assert.equal(JSON.parse(read(target, 'bodyshell.json')).components, undefined);
  rmSync(dir, { recursive: true, force: true });
});

test('check names a component marker that names no component', () => {
  const dir = copyFixture();
  const mods = join(dir, 'templates/kit/src/controls/mod.rs');
  writeFileSync(mods, read(mods).replace('component:stepper', 'component:steper'));
  assert.throws(() => run(['check', '--source', dir, '--stack', 'kit']), (e) => /F1 .*unknown component "steper"/.test(e.stdout));
  rmSync(dir, { recursive: true, force: true });
});

test("the fixture's manifest matches the schema, packages included", () => {
  const validate = validator(join(here, '..', 'schema'));
  assert.deepEqual(validate(JSON.parse(read(fixture, 'templates/kit/bodyshell.template.json')), 'bodyshell.template.schema.json'), []);
});

test('check compares the crates a component declares with its block of Cargo.toml', () => {
  assert.doesNotMatch(run(['check', '--source', fixture, '--stack', 'kit']), /E5/);
  const dir = copyFixture();
  const manifestPath = join(dir, 'templates/kit/bodyshell.template.json');
  const manifest = JSON.parse(read(manifestPath));
  const save = () => writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  const fails = (pattern) => assert.throws(() => run(['check', '--source', dir, '--stack', 'kit']), (e) => pattern.test(e.stdout));

  // Declared, but absent from the block.
  manifest.components.items.slider.packages.cargo.push({ name: 'libm', version: '0.2' });
  save();
  fails(/E5 component "slider": crate "libm" is declared but not in its block of Cargo\.toml/);
  // Declared otherwise than the block says.
  manifest.components.items.slider.packages.cargo = [{ name: 'num-traits', version: '0.3', defaultFeatures: false, features: ['std'] }];
  save();
  fails(/E5 component "slider": crate "num-traits" is declared as num-traits = \{ version = "0\.3"/);
  // In the block, but not declared.
  delete manifest.components.items.slider.packages;
  save();
  fails(/E5 component "slider": crate "num-traits" of its block of Cargo\.toml is not declared/);
  rmSync(dir, { recursive: true, force: true });
});

test('the example item of the registry README matches the native item schema', () => {
  const validate = validator(join(here, '..', 'schema'));
  const readme = read(here, '..', '..', '..', 'registry', 'README.md');
  const section = readme.slice(readme.indexOf('## Native registries'));
  const example = JSON.parse(/```json\r?\n([\s\S]*?)\r?\n```/.exec(section)[1]);
  assert.deepEqual(validate(example, 'registry-item.native.schema.json'), []);
  // The schema refuses an item without its toolkit, or with a field of its own.
  const { toolkit, ...without } = example;
  assert.ok(toolkit);
  assert.match(validate(without, 'registry-item.native.schema.json').join('\n'), /"toolkit" is missing/);
  assert.match(validate({ ...example, extra: 1 }, 'registry-item.native.schema.json').join('\n'), /"extra" is not in the schema/);
});


test('registry writes a native registry, its base item and pages, and --check compares them', () => {
  const validate = validator(join(here, '..', 'schema'));
  const src = copyFixture();
  const out = join(src, 'registry');
  assert.match(run(['registry', '--source', src]), /kit: 4 components and their pages written/);
  const item = (name) => JSON.parse(read(out, 'kit', `${name}.json`));
  for (const name of ['base', 'button', 'slider', 'stepper']) {
    assert.deepEqual(validate(item(name), 'registry-item.native.schema.json'), [], name);
    assert.ok(existsSync(join(out, 'kit', 'docs', `${name}.md`)), name);
  }
  const index = JSON.parse(read(out, 'kit', 'registry.json'));
  assert.deepEqual(index.items.map((i) => i.name), ['base', 'button', 'slider', 'stepper']);
  assert.deepEqual(index.toolkit, { crate: 'gpui_ce_kit', version: '0.3.0' });

  // The base item: the files every component reads, as a project with the core alone has them.
  const base = item('base');
  assert.equal(base.type, 'registry:style');
  assert.deepEqual(base.files.map((f) => f.target), ['src/theme.rs', 'locales/fr.toml']);
  assert.doesNotMatch(base.files[1].content, /Volume|@bodyshell/);
  // A component: its own file, the lines of its blocks, its crates, its texts.
  const slider = item('slider');
  assert.deepEqual(slider.registryDependencies, ['base']);
  assert.deepEqual(slider.files.map((f) => f.target), ['src/controls/slider.rs']);
  assert.deepEqual(slider.register, [{ file: 'src/controls/mod.rs', anchor: '// The controls, one file each.', line: 'pub mod slider;' }]);
  assert.deepEqual(slider.messages, [{ language: 'fr', target: 'locales/fr.toml', texts: { Volume: 'Volume', Muted: 'Muet' } }]);
  assert.equal(slider.packages.cargo[0].name, 'num-traits');
  // One that needs another lists it and leaves out the other's lines.
  const stepper = item('stepper');
  assert.deepEqual(stepper.registryDependencies, ['base', 'button']);
  assert.deepEqual(stepper.register.map((r) => r.line), ['pub mod stepper;']);
  assert.deepEqual(Object.keys(stepper.messages[0].texts), ['Step']);
  assert.match(read(out, 'kit', 'docs', 'stepper.md'), /\[button\]\(button\.md\)[\s\S]*## Example/);

  assert.match(run(['registry', '--source', src, '--check']), /kit: 4 components and their pages, up to date/);
  const fr = join(src, 'templates/kit/locales/fr.toml');
  writeFileSync(fr, read(fr).replace('"Muted" = "Muet"', '"Muted" = "Sourdine"'));
  assert.throws(() => run(['registry', '--source', src, '--check']), (e) => /slider\.json is out of date/.test(e.stdout));
  rmSync(src, { recursive: true, force: true });
});

test('a native registry refuses a toolkit its Cargo.toml does not ask for', () => {
  const src = copyFixture();
  const manifestPath = join(src, 'templates/kit/bodyshell.template.json');
  const manifest = JSON.parse(read(manifestPath));
  manifest.components.registry.toolkit.version = '0.4.0';
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  assert.throws(() => run(['registry', '--source', src]), (e) => /Cargo\.toml asks for gpui_ce_kit 0\.3\.0, components\.registry\.toolkit says 0\.4\.0/.test(e.stdout));
  rmSync(src, { recursive: true, force: true });
});
