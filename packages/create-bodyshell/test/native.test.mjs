// Native components: blocks marked by component in shared files, the crates a component declares, the native
// registry and its installer. The fixture template "kit" stands for a Rust toolkit (gpui-ce's shape).

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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
  // The texts of the component's module that no component block holds stay with the module.
  assert.doesNotMatch(fr, /Contrôles/);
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
  assert.match(read(target, 'locales/fr.toml'), /"Controls" = "Contrôles"/);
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

  // The base item: the files every component reads, as a project with the core alone has them; its translation
  // file comes as texts to merge.
  const base = item('base');
  assert.equal(base.type, 'registry:style');
  assert.deepEqual(base.files.map((f) => f.target), ['src/theme.rs']);
  assert.deepEqual(base.messages, [{ language: 'fr', target: 'locales/fr.toml', texts: { Settings: 'Réglages' } }]);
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

test('a toolkit taken from git and texts kept by key in JSON files: the registry reads them, add merges them', () => {
  const validate = validator(join(here, '..', 'schema'));
  const src = copyFixture();
  const kit = join(src, 'templates/kit');
  // The toolkit from git: Cargo.toml says no version, Cargo.lock says which.
  const cargo = join(kit, 'Cargo.toml');
  writeFileSync(cargo, read(cargo).replace('gpui-kit = { package = "gpui_ce_kit", version = "0.3.0" }', 'gpui_ce_kit = { git = "https://example.com/gpui", rev = "abc123" }'));
  // Texts by key, every language in its own file; a component's keys say what its block would.
  writeFileSync(join(kit, 'locales/en.json'), JSON.stringify({ kit: { title: 'Kit' }, app: { quit: 'Quit' }, button: { press: 'Press' }, slider: { volume: 'Volume', muted: 'Muted' }, stepper: { step: 'Step' } }, null, 2) + '\n');
  writeFileSync(join(kit, 'locales/fr.json'), JSON.stringify({ kit: { title: 'Kit' }, app: { quit: 'Quitter' }, button: { press: 'Appuyer' }, slider: { volume: 'Volume', muted: 'Muet' }, stepper: { step: 'Pas' } }, null, 2) + '\n');
  const manifestPath = join(kit, 'bodyshell.template.json');
  const manifest = JSON.parse(read(manifestPath));
  manifest.components.messages.push('locales/*.json');
  manifest.components.items.button.messageKeys = ['button'];
  manifest.components.items.slider.messageKeys = ['slider'];
  manifest.components.items.stepper.messageKeys = ['stepper', 'button'];
  manifest.components.registry.base.messageKeys = ['kit'];
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  assert.deepEqual(validate(manifest, 'bodyshell.template.schema.json'), []);
  run(['registry', '--source', src]);
  const item = (name) => JSON.parse(read(src, 'registry', 'kit', `${name}.json`));
  for (const name of ['base', 'button', 'slider', 'stepper']) assert.deepEqual(validate(item(name), 'registry-item.native.schema.json'), [], name);
  const json = (name) => item(name).messages.filter((m) => m.target.endsWith('.json'));
  assert.deepEqual(json('base'), [
    { language: 'en', target: 'locales/en.json', texts: { 'kit.title': 'Kit' } },
    { language: 'fr', target: 'locales/fr.json', texts: { 'kit.title': 'Kit' } },
  ]);
  assert.deepEqual(json('slider')[1], { language: 'fr', target: 'locales/fr.json', texts: { 'slider.volume': 'Volume', 'slider.muted': 'Muet' } });
  // The keys of the components it needs are theirs.
  assert.deepEqual(json('stepper').map((m) => m.texts), [{ 'stepper.step': 'Step' }, { 'stepper.step': 'Pas' }]);

  // A project of its own: its texts stay, with their indentation, and the items' join them once.
  const project = join(src, 'other');
  mkdirSync(join(project, 'locales'), { recursive: true });
  writeFileSync(join(project, 'Cargo.toml'), '[package]\nname = "other"\nversion = "0.1.0"\n\n[dependencies]\ngpui = { package = "gpui_ce_kit", version = "0.3" }\n');
  writeFileSync(join(project, 'Cargo.lock'), 'version = 4\n\n[[package]]\nname = "gpui_ce_kit"\nversion = "0.3.0"\n');
  writeFileSync(join(project, 'locales/en.json'), '{\n\t"mine": "Mine",\n\t"stepper": {\n\t\t"step": "One step"\n\t}\n}\n');
  const added = JSON.parse(run(['add', 'stepper', '--registry', join(src, 'registry', 'kit'), '--json'], project));
  assert.equal(read(project, 'locales/en.json'), '{\n\t"mine": "Mine",\n\t"stepper": {\n\t\t"step": "One step"\n\t},\n\t"kit": {\n\t\t"title": "Kit"\n\t},\n\t"button": {\n\t\t"press": "Press"\n\t}\n}\n');
  assert.deepEqual(JSON.parse(read(project, 'locales/fr.json')), { kit: { title: 'Kit' }, button: { press: 'Appuyer' }, stepper: { step: 'Pas' } });
  assert.equal(added.native.texts, 2 + 3 + 3);
  const again = JSON.parse(run(['add', 'stepper', '--registry', join(src, 'registry', 'kit'), '--json'], project));
  assert.deepEqual([again.present, again.files], [['stepper'], []]);

  // A version Cargo.lock does not lock is refused.
  manifest.components.registry.toolkit.version = '0.4.0';
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  assert.throws(() => run(['registry', '--source', src]), (e) => /Cargo\.lock locks gpui_ce_kit 0\.3\.0, components\.registry\.toolkit says 0\.4\.0/.test(e.stdout));
  rmSync(src, { recursive: true, force: true });
});

test('a native registry tells apart components that belong to the core, and leaves out texts the base does not show', () => {
  const src = copyFixture();
  const manifestPath = join(src, 'templates/kit/bodyshell.template.json');
  const manifest = JSON.parse(read(manifestPath));
  // Every project keeps the controls: their files belong to the core.
  delete manifest.modules.controls;
  delete manifest.modules.gallery.requires;
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  run(['registry', '--source', src]);
  const item = (name) => JSON.parse(read(src, 'registry', 'kit', `${name}.json`));
  // The base has none of their blocks, and of the texts only those its files show ("Quit" is the app's).
  assert.deepEqual(item('base').messages, [{ language: 'fr', target: 'locales/fr.toml', texts: { Settings: 'Réglages' } }]);
  assert.deepEqual(item('slider').register, [{ file: 'src/controls/mod.rs', anchor: '// The controls, one file each.', line: 'pub mod slider;' }]);
  assert.deepEqual(item('slider').messages[0].texts, { Volume: 'Volume', Muted: 'Muet' });
  assert.deepEqual(item('stepper').register.map((r) => r.line), ['pub mod stepper;']);

  // A base that shows no text still makes the translation file its code reads.
  const theme = join(src, 'templates/kit/src/theme.rs');
  writeFileSync(theme, read(theme).replace(/\/\/\/ The title[\s\S]*$/, ''));
  const fr = join(src, 'templates/kit/locales/fr.toml');
  writeFileSync(fr, read(fr).replace('"Press" = "Appuyer"\n', ''));
  run(['registry', '--source', src]);
  assert.deepEqual(item('base').messages, [{ language: 'fr', target: 'locales/fr.toml', texts: {} }]);
  const project = join(src, 'other');
  mkdirSync(project);
  writeFileSync(join(project, 'Cargo.toml'), '[package]\nname = "other"\nversion = "0.1.0"\n\n[dependencies]\ngpui = { package = "gpui_ce_kit", version = "0.3" }\n');
  writeFileSync(join(project, 'Cargo.lock'), 'version = 4\n\n[[package]]\nname = "gpui_ce_kit"\nversion = "0.3.0"\n');
  run(['add', 'button', '--registry', join(src, 'registry', 'kit')], project);
  assert.equal(read(project, 'locales', 'fr.toml'), '');
  assert.equal(read(project, 'src', 'controls', 'mod.rs'), 'pub mod button;\n');
  rmSync(src, { recursive: true, force: true });
});

test('a native registry reads a gettext catalogue named after the package, and add merges into the project\'s own', () => {
  const src = copyFixture();
  const kit = join(src, 'templates/kit');
  const manifestPath = join(kit, 'bodyshell.template.json');
  const manifest = JSON.parse(read(manifestPath));
  // Slint's way: locales/<language>/LC_MESSAGES/<package>.po, renamed with the project.
  const catalogue = 'locales/fr/LC_MESSAGES/kit-app.po';
  manifest.components.messages = ['locales/**/*.po'];
  manifest.components.registry.base.files = ['src/theme.rs', catalogue];
  manifest.identity.renames = [{ from: catalogue, to: 'locales/fr/LC_MESSAGES/{slug}.po' }];
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  const po = read(kit, 'locales/fr.toml')
    .split('\n')
    .map((l) => l.replace(/^"(.*)" = "(.*)"$/, 'msgid "$1"\nmsgstr "$2"\n'))
    .join('\n')
    .replace('msgid "Muted"', 'msgid ""\n"Mut"\n"ed"');
  rmSync(join(kit, 'locales/fr.toml'));
  mkdirSync(join(kit, 'locales/fr/LC_MESSAGES'), { recursive: true });
  writeFileSync(join(kit, catalogue), `msgid ""\nmsgstr ""\n"Language: fr\\n"\n\n${po}`);
  run(['registry', '--source', src]);
  const item = (name) => JSON.parse(read(src, 'registry', 'kit', `${name}.json`));
  const target = 'locales/fr/LC_MESSAGES/{slug}.po';
  assert.deepEqual(item('base').messages, [{ language: 'fr', target, texts: { Settings: 'Réglages' } }]);
  assert.deepEqual(item('slider').messages, [{ language: 'fr', target, texts: { Volume: 'Volume', Muted: 'Muet' } }]);

  // In a project made otherwise, the catalogue takes the package's name and a header; adding again changes nothing.
  const project = join(src, 'other');
  mkdirSync(project);
  writeFileSync(join(project, 'Cargo.toml'), '[package]\nname = "other_app"\nversion = "0.1.0"\n\n[dependencies]\ngpui = { package = "gpui_ce_kit", version = "0.3" }\n');
  writeFileSync(join(project, 'Cargo.lock'), 'version = 4\n\n[[package]]\nname = "gpui_ce_kit"\nversion = "0.3.0"\n');
  run(['add', 'slider', '--registry', join(src, 'registry', 'kit')], project);
  const file = join(project, 'locales/fr/LC_MESSAGES/other_app.po');
  const header = 'msgid ""\nmsgstr ""\n"Content-Type: text/plain; charset=UTF-8\\n"\n"Language: fr\\n"\n';
  assert.equal(read(file), `${header}\nmsgid "Settings"\nmsgstr "Réglages"\n\nmsgid "Volume"\nmsgstr "Volume"\n\nmsgid "Muted"\nmsgstr "Muet"\n`);
  run(['add', 'slider', 'stepper', '--registry', join(src, 'registry', 'kit')], project);
  assert.match(read(file), /msgstr "Muet"\n\nmsgid "Press"\nmsgstr "Appuyer"\n\nmsgid "Step"\nmsgstr "Pas"\n$/);
  const before = read(file);
  run(['add', 'slider', 'stepper', '--registry', join(src, 'registry', 'kit')], project);
  assert.equal(read(file), before);

  // An entry an item cannot carry is refused by name.
  writeFileSync(join(kit, catalogue), read(kit, catalogue).replace('msgid "Step"', 'msgctxt "count"\nmsgid "Step"'));
  assert.throws(() => run(['registry', '--source', src]), (e) => /stepper: locales\/fr\/LC_MESSAGES\/kit-app\.po: "Step" has a context or plural forms/.test(`${e.stdout}${e.stderr}`));
  rmSync(src, { recursive: true, force: true });
});

/** A Rust project of the toolkit that create-bodyshell did not make, and the fixture's registry beside it. */
function foreignProject({ toolkit = '0.3.2' } = {}) {
  const src = copyFixture();
  run(['registry', '--source', src]);
  const project = join(src, 'other');
  mkdirSync(join(project, 'src', 'controls'), { recursive: true });
  writeFileSync(join(project, 'Cargo.toml'), '[package]\nname = "other"\nversion = "0.1.0"\n\n[dependencies]\ngpui = { package = "gpui_ce_kit", version = "0.3" }\n\n[dev-dependencies]\npretty_assertions = "1"\n');
  writeFileSync(join(project, 'Cargo.lock'), `version = 4\n\n[[package]]\nname = "gpui_ce_kit"\nversion = "${toolkit}"\n\n[[package]]\nname = "other"\nversion = "0.1.0"\n`);
  writeFileSync(join(project, 'src', 'controls', 'mod.rs'), '// Our own controls.\npub mod knob;\n');
  return { src, project, registry: join(src, 'registry', 'kit') };
}

test('add installs native items into a project not made by create-bodyshell, and twice changes nothing', () => {
  const validate = validator(join(here, '..', 'schema'));
  const { src, project, registry } = foreignProject();
  // A dry run says what would come and writes nothing.
  const preview = JSON.parse(run(['add', 'stepper', 'slider', '--registry', registry, '--dry-run', '--json'], project));
  assert.deepEqual(validate(preview, 'add.schema.json'), []);
  assert.equal(preview.dryRun, true);
  assert.deepEqual(preview.added, { modules: [], components: ['stepper', 'slider'], brought: ['base', 'button'] });
  assert.ok(!existsSync(join(project, 'src', 'theme.rs')));

  const first = JSON.parse(run(['add', 'stepper', 'slider', '--registry', registry, '--json'], project));
  assert.deepEqual(validate(first, 'add.schema.json'), []);
  assert.deepEqual(first.native, { toolkit: { crate: 'gpui_ce_kit', version: '0.3.2' }, crates: ['serde', 'num-traits'], texts: 5 });
  assert.deepEqual(first.files, ['Cargo.toml', 'locales/fr.toml', 'src/controls/button.rs', 'src/controls/mod.rs', 'src/controls/slider.rs', 'src/controls/stepper.rs', 'src/theme.rs']);
  // The base item first, then the files, the crates, the texts and the registration lines.
  assert.match(read(project, 'src', 'theme.rs'), /ACCENT/);
  assert.match(read(project, 'src', 'controls', 'stepper.rs'), /use super::button::button/);
  const cargo = read(project, 'Cargo.toml');
  assert.match(cargo, /gpui_ce_kit", version = "0\.3" \}\nserde = "1"\nnum-traits = \{ version = "0\.2", default-features = false, features = \["std"\] \}\n\n\[dev-dependencies\]/);
  const fr = read(project, 'locales', 'fr.toml');
  for (const [en, tr] of [['Settings', 'Réglages'], ['Press', 'Appuyer'], ['Step', 'Pas'], ['Volume', 'Volume'], ['Muted', 'Muet']]) {
    assert.equal(fr.split(`"${en}" = "${tr}"`).length, 2, en);
  }
  assert.equal(read(project, 'src', 'controls', 'mod.rs'), '// Our own controls.\npub mod knob;\npub mod button;\npub mod stepper;\npub mod slider;\n');

  // Again: everything is there, nothing changes.
  const snapshot = ['Cargo.toml', 'locales/fr.toml', 'src/controls/mod.rs'].map((f) => read(project, f));
  const second = JSON.parse(run(['add', 'stepper', 'slider', '--registry', registry, '--json'], project));
  assert.deepEqual(validate(second, 'add.schema.json'), []);
  assert.deepEqual([second.added.components, second.added.brought, second.present, second.files], [[], [], ['stepper', 'slider'], []]);
  assert.deepEqual(['Cargo.toml', 'locales/fr.toml', 'src/controls/mod.rs'].map((f) => read(project, f)), snapshot);
  // A file of an item with lines inserted among its own (registration lines) is still that item's.
  const theme = join(project, 'src', 'theme.rs');
  writeFileSync(theme, read(theme).replace('pub const ACCENT', 'pub mod extra;\npub const ACCENT'));
  assert.deepEqual(JSON.parse(run(['add', 'slider', '--registry', registry, '--json'], project)).present, ['slider']);

  // By file, by --source and --stack, and by the toolkit the project uses: the same items.
  assert.match(run(['add', join(registry, 'slider.json')], project), /slider is already in the project/);
  assert.match(run(['add', 'button', '--source', src, '--stack', 'kit'], project), /button is already in the project/);
  assert.match(run(['add', 'button', '--source', src], project), /button is already in the project/);
  rmSync(src, { recursive: true, force: true });
});

test('add refuses another version of the toolkit, a file of other content and an unknown item, writing nothing', () => {
  const { src, project, registry } = foreignProject({ toolkit: '0.4.1' });
  const error = (args) => {
    let out;
    assert.throws(() => run([...args, '--json'], project), (e) => ((out = JSON.parse(e.stdout)), true));
    return out.error;
  };
  const version = error(['add', 'slider', '--registry', registry]);
  assert.equal(version.code, 'E_TOOLKIT_VERSION');
  assert.deepEqual(version.details, { crate: 'gpui_ce_kit', locked: ['0.4.1'], accepts: '0.3.0' });
  writeFileSync(join(project, 'Cargo.lock'), 'version = 4\n');
  assert.equal(error(['add', 'slider', '--registry', registry]).code, 'E_TOOLKIT_MISSING');
  writeFileSync(join(project, 'Cargo.lock'), '[[package]]\nname = "gpui_ce_kit"\nversion = "0.3.0"\n');
  writeFileSync(join(project, 'src', 'theme.rs'), '// Our own theme.\n');
  const exists = error(['add', 'slider', '--registry', registry]);
  assert.equal(exists.code, 'E_EXISTS');
  assert.deepEqual(exists.details.files, ['src/theme.rs']);
  assert.ok(!existsSync(join(project, 'src', 'controls', 'slider.rs')));
  assert.equal(error(['add', 'nope', '--registry', registry]).code, 'E_UNKNOWN_ITEM');
  assert.equal(error(['add', 'slider']).code, 'E_USAGE');
  rmSync(src, { recursive: true, force: true });
});

test('in a project made by create-bodyshell, an item of its template is added by its name', () => {
  const dir = tmp();
  run(['app', '-s', 'kit', '-p', 'minimal', '--source', fixture, '-y'], dir);
  const target = join(dir, 'app');
  const src = copyFixture();
  run(['registry', '--source', src]);
  assert.match(run(['add', join(src, 'registry', 'kit', 'slider.json'), '--source', fixture], target), /Added slider/);
  assert.match(read(target, 'src/controls/mod.rs'), /^pub mod slider;$/m);
  rmSync(dir, { recursive: true, force: true });
  rmSync(src, { recursive: true, force: true });
});
