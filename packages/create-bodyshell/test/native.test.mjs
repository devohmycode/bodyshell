// Native components: blocks marked by component in shared files, the crates a component declares, the native
// registry and its installer. The fixture template "kit" stands for a Rust toolkit (gpui-ce's shape), "pykit" for a
// Python one (pyside's shape: pip packages, texts keyed by TOML tables, files in the project's package), "nodekit" for
// one on npm (ink's shape: npm packages read from imports, texts in TypeScript catalogues), "cppkit" for one that
// CMake fetches (ftxui's shape: texts in C++ catalogues, each component's sources a line of cmake/Components.cmake).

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

test("a page shows a component's block of rules in a style sheet whole, as CSS, and its other lines one by one", () => {
  const src = copyFixture();
  const rules = ['/* The controls, one block each. */', '/* @bodyshell:if component:slider */', 'Slider {', '    height: 1;', '}', '', 'App.-ascii Slider {', '    border: ascii $border;', '}', '/* @bodyshell:end */', ''];
  writeFileSync(join(src, 'templates/kit/src/controls/controls.tcss'), rules.join('\n'));
  run(['registry', '--source', src]);
  const page = read(src, 'registry', 'kit', 'docs', 'slider.md');
  const css = ['- its rules in `src/controls/controls.tcss`:', '  ```css', '  Slider {', '      height: 1;', '  }', '', '  App.-ascii Slider {', '      border: ascii $border;', '  }', '  ```'];
  assert.ok(page.includes(css.join('\n')), page);
  assert.match(page, /^- `pub mod slider;` in `src\/controls\/mod\.rs`$/m);
  assert.doesNotMatch(page, /- `\}` in/);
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

test('flat JSON texts, a language over several files: the registry reads them by whole key, add keeps them flat', () => {
  const validate = validator(join(here, '..', 'schema'));
  const src = copyFixture();
  const kit = join(src, 'templates/kit');
  // Avalonia's shape: each text under its whole key, and a module's texts in a file of their own per language.
  const write = (name, data) => writeFileSync(join(kit, 'locales', name), JSON.stringify(data, null, 2) + '\n');
  write('en.json', { 'kit.title': 'Kit', 'common.on': 'On', 'common.off': 'Off' });
  write('fr.json', { 'kit.title': 'Kit', 'common.on': 'Activé', 'common.off': 'Désactivé' });
  write('gallery.en.json', { 'stepper.step': 'Step' });
  write('gallery.fr.json', { 'stepper.step': 'Pas' });
  const manifestPath = join(kit, 'bodyshell.template.json');
  const manifest = JSON.parse(read(manifestPath));
  manifest.components.messages.push('locales/*.json');
  manifest.components.items.button.messageKeys = ['common.on'];
  manifest.components.items.slider.messageKeys = ['common'];
  manifest.components.items.stepper.messageKeys = ['stepper.step', 'common.on'];
  manifest.components.registry.base.messageKeys = ['kit.title'];
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  run(['registry', '--source', src]);
  const item = (name) => JSON.parse(read(src, 'registry', 'kit', `${name}.json`));
  for (const name of ['base', 'button', 'slider', 'stepper']) assert.deepEqual(validate(item(name), 'registry-item.native.schema.json'), [], name);
  const json = (name) => item(name).messages.filter((m) => m.target.endsWith('.json'));
  assert.deepEqual(json('base'), [
    { language: 'en', target: 'locales/en.json', texts: { 'kit.title': 'Kit' }, flat: true },
    { language: 'fr', target: 'locales/fr.json', texts: { 'kit.title': 'Kit' }, flat: true },
  ]);
  // A key that starts several texts takes them all.
  assert.deepEqual(json('slider')[1].texts, { 'common.on': 'Activé', 'common.off': 'Désactivé' });
  // The language of gallery.fr.json is fr; the files that hold none of the keys are left out.
  assert.deepEqual(json('stepper'), [
    { language: 'en', target: 'locales/gallery.en.json', texts: { 'stepper.step': 'Step' }, flat: true },
    { language: 'fr', target: 'locales/gallery.fr.json', texts: { 'stepper.step': 'Pas' }, flat: true },
  ]);

  // Into a project's flat file, and a file the project lacks, made flat.
  const project = join(src, 'other');
  mkdirSync(join(project, 'locales'), { recursive: true });
  writeFileSync(join(project, 'Cargo.toml'), '[package]\nname = "other"\nversion = "0.1.0"\n\n[dependencies]\ngpui = { package = "gpui_ce_kit", version = "0.3" }\n');
  writeFileSync(join(project, 'Cargo.lock'), 'version = 4\n\n[[package]]\nname = "gpui_ce_kit"\nversion = "0.3.0"\n');
  writeFileSync(join(project, 'locales/en.json'), '{\n  "mine.text": "Mine",\n  "common.on": "Lit"\n}\n');
  run(['add', 'stepper', '--registry', join(src, 'registry', 'kit')], project);
  assert.equal(read(project, 'locales/en.json'), '{\n  "mine.text": "Mine",\n  "common.on": "Lit",\n  "kit.title": "Kit"\n}\n');
  assert.deepEqual(JSON.parse(read(project, 'locales/gallery.fr.json')), { 'stepper.step': 'Pas' });
  const again = JSON.parse(run(['add', 'stepper', '--registry', join(src, 'registry', 'kit'), '--json'], project));
  assert.deepEqual([again.present, again.files], [['stepper'], []]);

  // A key that no file of a language holds is refused.
  write('gallery.fr.json', {});
  assert.throws(() => run(['registry', '--source', src]), (e) => /no JSON translation file in "fr" has the key "stepper\.step"/.test(e.stdout));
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

// A shared file whose component blocks repeat lines found elsewhere in it (`}` closes the function too, every arm
// returns `ACCENT`), and a block two components share between a block of each.
const SHARED_THEME = `// The theme every control reads.
pub const ACCENT: &str = "#3b82f6";
/// The title of the settings, which the controls show (the app's "Quit" is not the theme's).
pub const SETTINGS: &str = "Settings";
// @bodyshell:if component:button
pub const PRESSED: &str = "#2563eb";
// @bodyshell:end
// @bodyshell:if component:button || component:slider
pub const HOVER: &str = "#60a5fa";
// @bodyshell:end
// @bodyshell:if component:slider
pub const TRACK: &str = "#e5e7eb";
// @bodyshell:end

/// The accent of a control.
pub fn accent(control: &str) -> &'static str {
    match control {
        // @bodyshell:if component:button
        "button" => {
            ACCENT
        }
        // @bodyshell:end
        // @bodyshell:if component:slider
        "slider" => {
            ACCENT
        }
        // @bodyshell:end
        _ => ACCENT,
    }
}
`;

test("add brings a component's block whole, though its lines are elsewhere in the file, and twice changes nothing", () => {
  const src = copyFixture();
  writeFileSync(join(src, 'templates/kit/src/theme.rs'), SHARED_THEME);
  run(['registry', '--source', src]);
  const registry = join(src, 'registry', 'kit');
  const arm = (name) => `        "${name}" => {\n            ACCENT\n        }\n`;
  const commit = (cwd) => {
    execFileSync('git', ['add', '-A'], { cwd });
    execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '-m', 'add'], { cwd });
  };

  // A project made by create-bodyshell: the same file as the template's own, in either order.
  run(['full', '-s', 'kit', '-p', 'full', '--source', src, '--no-git', '-y'], src);
  const full = read(src, 'full', 'src', 'theme.rs');
  assert.ok(full.includes(arm('button') + arm('slider')));
  for (const order of [['button', 'slider'], ['slider', 'button']]) {
    const name = `made-${order.join('-')}`;
    run([name, '-s', 'kit', '-p', 'minimal', '--source', src, '-y'], src);
    const target = join(src, name);
    for (const c of order) {
      run(['add', c, '--source', src], target);
      commit(target);
    }
    // git may check the files out with CRLF.
    assert.equal(read(target, 'src', 'theme.rs').replace(/\r\n/g, '\n'), full, name);
    assert.match(run(['add', 'slider', '--source', src], target), /slider is already in the project/);
  }

  // A project made otherwise: each block arrives whole after its anchor, the shared one once.
  for (const order of [['button', 'slider'], ['slider', 'button']]) {
    const project = join(src, `other-${order.join('-')}`);
    mkdirSync(join(project, 'src', 'controls'), { recursive: true });
    writeFileSync(join(project, 'Cargo.toml'), '[package]\nname = "other"\nversion = "0.1.0"\n\n[dependencies]\ngpui = { package = "gpui_ce_kit", version = "0.3" }\n');
    writeFileSync(join(project, 'Cargo.lock'), 'version = 4\n\n[[package]]\nname = "gpui_ce_kit"\nversion = "0.3.2"\n');
    writeFileSync(join(project, 'src', 'controls', 'mod.rs'), '// Our own controls.\n');
    for (const c of order) run(['add', c, '--registry', registry], project);
    const theme = read(project, 'src', 'theme.rs');
    // The last one in goes first, right after its anchor.
    const [first, second] = [...order].reverse();
    assert.ok(theme.includes(`    match control {\n${arm(first)}${arm(second)}        _ => ACCENT,\n    }\n}\n`), theme);
    assert.ok(theme.includes('pub const SETTINGS: &str = "Settings";\npub const PRESSED: &str = "#2563eb";\npub const HOVER: &str = "#60a5fa";\npub const TRACK: &str = "#e5e7eb";\n'), theme);
    assert.equal(theme.split('HOVER').length, 2, theme);
    const again = JSON.parse(run(['add', 'button', 'slider', '--registry', registry, '--json'], project));
    assert.deepEqual([again.present, again.files], [['button', 'slider'], []]);
    assert.equal(read(project, 'src', 'theme.rs'), theme);
  }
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

test("in a project made by create-bodyshell, a component brings its texts of a module's JSON file, not the module's", () => {
  const src = copyFixture();
  const kit = join(src, 'templates/kit');
  // Avalonia's shape: the core's texts, and the controls' in a file of their own, which holds a component's too.
  const write = (name, data) => writeFileSync(join(kit, 'locales', name), JSON.stringify(data, null, 2) + '\n');
  write('en.json', { 'kit.title': 'Kit' });
  write('fr.json', { 'kit.title': 'Kit' });
  write('controls.en.json', { 'stepper.step': 'Step', 'controls.title': 'Every control' });
  write('controls.fr.json', { 'stepper.step': 'Pas', 'controls.title': 'Chaque contrôle' });
  const manifestPath = join(kit, 'bodyshell.template.json');
  const manifest = JSON.parse(read(manifestPath));
  manifest.components.messages.push('locales/*.json');
  manifest.modules.controls.files.push('locales/controls.*.json');
  manifest.components.items.stepper.messageKeys = ['stepper.step'];
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  const dir = tmp();
  run(['app', '-s', 'kit', '-p', 'minimal', '--source', src, '--no-git', '-y'], dir);
  const target = join(dir, 'app');
  assert.ok(!existsSync(join(target, 'locales/controls.en.json')));
  run(['add', 'stepper', '--source', src], target);
  assert.deepEqual(JSON.parse(read(target, 'locales/controls.en.json')), { 'stepper.step': 'Step' });
  assert.deepEqual(JSON.parse(read(target, 'locales/controls.fr.json')), { 'stepper.step': 'Pas' });
  assert.deepEqual(JSON.parse(read(target, 'locales/en.json')), { 'kit.title': 'Kit' });
  rmSync(dir, { recursive: true, force: true });
  rmSync(src, { recursive: true, force: true });
});

test('pyproject.toml: requirements read, compared and added to the dependencies of [project]', async () => {
  const { addRequirements, componentRequirements, parseRequirement, sameRequirement } = await import('../dist/pyproject.js');
  assert.deepEqual(parseRequirement('Rich[jupyter, ansi] >= 13.0, <14'), { name: 'Rich', version: '>=13.0,<14', features: ['jupyter', 'ansi'] });
  assert.ok(sameRequirement({ name: 'Py_Yaml', version: '>=6' }, { name: 'py-yaml', version: '>= 6' }));
  assert.ok(!sameRequirement({ name: 'pyyaml', version: '>=6' }, { name: 'pyyaml', version: '>=7' }));

  const template = '[project]\nname = "app"\ndependencies = [\n    "pyside6-essentials>=6.12.1,<6.13",\n    # @bodyshell:if component:chart\n    "numpy>=2.3,<3",\n    # @bodyshell:end\n]\n\n[dependency-groups]\ndev = [\n    # @bodyshell:if component:chart\n    "pytest>=9",\n    # @bodyshell:end\n]\n';
  assert.deepEqual([...componentRequirements(template)], [['chart', [{ name: 'numpy', version: '>=2.3,<3' }]]]);

  const numpy = { name: 'numpy', version: '>=2.3,<3' };
  const rich = { name: 'rich', version: '>=13', features: ['jupyter'] };
  // Spread over lines, the last one without its comma: it gets one, and the new ones go before "]".
  const many = addRequirements('[project]\nname = "app"\ndependencies = [\n  "PySide6-Essentials>=6.12"\n]\n\n[tool.uv]\n', [numpy, rich, { name: 'pyside6_essentials', version: '>=6' }]);
  assert.deepEqual(many.added, ['numpy', 'rich']);
  assert.equal(many.text, '[project]\nname = "app"\ndependencies = [\n  "PySide6-Essentials>=6.12",\n  "numpy>=2.3,<3",\n  "rich[jupyter]>=13",\n]\n\n[tool.uv]\n');
  assert.deepEqual(addRequirements(many.text, [numpy]), { text: many.text, added: [] });
  // On one line, as `uv init` writes an empty list.
  assert.equal(addRequirements('[project]\nname = "app"\ndependencies = []\n', [numpy]).text, '[project]\nname = "app"\ndependencies = [\n    "numpy>=2.3,<3",\n]\n');
  // No list yet, line endings kept.
  assert.equal(addRequirements('[project]\r\nname = "app"\r\n\r\n[tool.uv]\r\n', [numpy]).text, '[project]\r\nname = "app"\r\ndependencies = [\r\n    "numpy>=2.3,<3",\r\n]\r\n\r\n[tool.uv]\r\n');
  assert.equal(addRequirements('[tool.uv]\n', [numpy]), null);
});

test('check compares the pip packages a component declares with its block of pyproject.toml', () => {
  const dir = copyFixture();
  const manifestPath = join(dir, 'templates/kit/bodyshell.template.json');
  const manifest = JSON.parse(read(manifestPath));
  const save = () => writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  const fails = (pattern) => assert.throws(() => run(['check', '--source', dir, '--stack', 'kit']), (e) => pattern.test(e.stdout));
  writeFileSync(join(dir, 'templates/kit/pyproject.toml'), '[project]\nname = "kit-app"\nversion = "0.1.0"\ndependencies = [\n    # @bodyshell:if component:slider\n    "numpy[extra]>=2.3,<3",\n    # @bodyshell:end\n]\n');
  manifest.components.items.slider.packages.pip = [{ name: 'NumPy', version: '>=2.3, <3', features: ['extra'] }];
  save();
  assert.doesNotMatch(run(['check', '--source', dir, '--stack', 'kit']), /E5/);
  manifest.components.items.slider.packages.pip = [{ name: 'numpy', version: '>=2.4,<3', features: ['extra'] }];
  save();
  fails(/E5 component "slider": package "numpy" is declared as numpy\[extra\]>=2\.4,<3, its block of pyproject\.toml says numpy\[extra\]>=2\.3,<3/);
  manifest.components.items.slider.packages.pip = [{ name: 'scipy', version: '>=1' }];
  save();
  fails(/E5 component "slider": package "scipy" is declared but not in its block of pyproject\.toml[\s\S]*package "numpy" of its block of pyproject\.toml is not declared in components\.items\.slider\.packages\.pip/);
  rmSync(dir, { recursive: true, force: true });
});

test("add puts an item's pip packages into the project's pyproject.toml, once", () => {
  const { src, project, registry } = foreignProject();
  const slider = JSON.parse(read(registry, 'slider.json'));
  slider.packages.pip = [{ name: 'numpy', version: '>=2.3,<3' }];
  writeFileSync(join(registry, 'slider.json'), JSON.stringify(slider));
  writeFileSync(join(project, 'pyproject.toml'), '[project]\nname = "other"\ndependencies = []\n');
  const first = JSON.parse(run(['add', 'slider', '--registry', registry, '--json'], project));
  assert.deepEqual(first.native.pip, ['numpy']);
  assert.ok(first.files.includes('pyproject.toml'));
  assert.equal(read(project, 'pyproject.toml'), '[project]\nname = "other"\ndependencies = [\n    "numpy>=2.3,<3",\n]\n');
  const second = JSON.parse(run(['add', 'slider', '--registry', registry, '--json'], project));
  assert.deepEqual([second.present, second.files, second.native.pip], [['slider'], [], undefined]);
  rmSync(src, { recursive: true, force: true });
});

test('a native registry of a pip toolkit: keyed texts, its paths in the project package, its packages', () => {
  const validate = validator(join(here, '..', 'schema'));
  assert.deepEqual(validate(JSON.parse(read(fixture, 'templates/pykit/bodyshell.template.json')), 'bodyshell.template.schema.json'), []);
  const src = copyFixture();
  assert.match(run(['registry', '--source', src]), /pykit: 3 components and their pages written/);
  const item = (name) => JSON.parse(read(src, 'registry', 'pykit', `${name}.json`));
  for (const name of ['base', 'switch', 'chip']) assert.deepEqual(validate(item(name), 'registry-item.native.schema.json'), [], name);
  const toolkit = { crate: 'PySide6-Essentials', version: '>=6.12.1,<6.13', ecosystem: 'pip' };
  assert.deepEqual(JSON.parse(read(src, 'registry', 'pykit', 'registry.json')).toolkit, toolkit);
  // The base: its files under the project's package, and of the texts only the one its files show.
  const base = item('base');
  assert.deepEqual(base.files.map((f) => f.target), ['src/{snake}/theme.py', 'src/{snake}/qml/AppStyle/qmldir']);
  assert.equal(base.files[1].content, 'module AppStyle\n');
  assert.deepEqual(base.messages, [
    { language: 'en', target: 'src/{snake}/locales/en.toml', texts: { 'app.title': 'Pykit App' }, keyed: true },
    { language: 'fr', target: 'src/{snake}/locales/fr.toml', texts: { 'app.title': 'Pykit App' }, keyed: true },
  ]);
  // A component: its texts by key in both languages, its registration line, its pip package.
  const sw = item('switch');
  assert.deepEqual(sw.messages.map((m) => [m.language, m.texts]), [['en', { 'control.on': 'On', 'control.off': 'Off' }], ['fr', { 'control.on': 'Activé', 'control.off': 'Désactivé' }]]);
  assert.deepEqual(sw.register, [{ file: 'src/{snake}/qml/AppStyle/qmldir', anchor: 'module AppStyle', line: 'Switch 1.0 Switch.qml' }]);
  assert.deepEqual(item('chip').packages, { pip: [{ name: 'humanize', version: '>=4.12,<5' }] });
  assert.deepEqual(item('chip').messages[1].texts, { 'chip.remove': 'Retirer %1' });
  assert.match(read(src, 'registry', 'pykit', 'docs', 'chip.md'), /the pip package `humanize` >=4\.12,<5/);

  // The template must ask for the toolkit as the registry says.
  const manifestPath = join(src, 'templates/pykit/bodyshell.template.json');
  const manifest = JSON.parse(read(manifestPath));
  manifest.components.registry.toolkit.version = '>=6.13';
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  assert.throws(() => run(['registry', '--source', src]), (e) => /pyproject\.toml asks for PySide6-Essentials >=6\.12\.1,<6\.13, components\.registry\.toolkit says >=6\.13/.test(e.stdout));
  rmSync(src, { recursive: true, force: true });
});

test('add installs pip native items into a Python project: its package, its texts by key, its uv.lock', () => {
  const src = copyFixture();
  run(['registry', '--source', src]);
  const registry = join(src, 'registry', 'pykit');
  const project = join(src, 'other');
  mkdirSync(join(project, 'src', 'my_app', 'locales'), { recursive: true });
  writeFileSync(join(project, 'pyproject.toml'), '[project]\nname = "My-App"\nversion = "0.1.0"\ndependencies = [\n    "pyside6>=6.12",\n]\n');
  writeFileSync(join(project, 'src', 'my_app', 'locales', 'en.toml'), '[app]\ntitle = "Mine"\nquit = "Quit"\n');
  const error = (args) => {
    let out;
    assert.throws(() => run([...args, '--json'], project), (e) => ((out = JSON.parse(e.stdout)), true));
    return out.error;
  };
  assert.match(error(['add', 'switch', '--registry', registry]).hint, /uv lock/);
  writeFileSync(join(project, 'uv.lock'), 'version = 1\n\n[[package]]\nname = "pyside6-essentials"\nversion = "6.11.2"\n');
  assert.equal(error(['add', 'switch', '--registry', registry]).code, 'E_TOOLKIT_VERSION');
  writeFileSync(join(project, 'uv.lock'), 'version = 1\n\n[[package]]\nname = "pyside6-essentials"\nversion = "6.12.3"\n');

  const first = JSON.parse(run(['add', 'switch', 'chip', '--registry', registry, '--json'], project));
  assert.deepEqual(first.native, { toolkit: { crate: 'PySide6-Essentials', version: '6.12.3' }, crates: [], pip: ['humanize'], texts: 7 });
  assert.deepEqual(first.files, ['pyproject.toml', 'src/my_app/locales/en.toml', 'src/my_app/locales/fr.toml', 'src/my_app/qml/AppStyle/Switch.qml', 'src/my_app/qml/AppStyle/qmldir', 'src/my_app/qml/components/Chip.qml', 'src/my_app/theme.py']);
  // The project's own text is kept; the others go into their tables.
  assert.equal(read(project, 'src', 'my_app', 'locales', 'en.toml'), '[app]\ntitle = "Mine"\nquit = "Quit"\n\n[control]\non = "On"\noff = "Off"\n\n[chip]\nremove = "Remove %1"\n');
  assert.equal(read(project, 'src', 'my_app', 'locales', 'fr.toml'), '[app]\ntitle = "Pykit App"\n\n[control]\non = "Activé"\noff = "Désactivé"\n\n[chip]\nremove = "Retirer %1"\n');
  assert.equal(read(project, 'src', 'my_app', 'qml', 'AppStyle', 'qmldir'), 'module AppStyle\nSwitch 1.0 Switch.qml\n');
  assert.match(read(project, 'pyproject.toml'), /"pyside6>=6\.12",\n    "humanize>=4\.12,<5",\n\]/);
  // Again: nothing changes; by --source alone, the toolkit in uv.lock finds the template.
  const second = JSON.parse(run(['add', 'switch', 'chip', '--registry', registry, '--json'], project));
  assert.deepEqual([second.present, second.files], [['switch', 'chip'], []]);
  assert.match(run(['add', 'chip', '--source', src], project), /chip is already in the project/);
  // The package pyproject.toml names for the build backend wins over the project's name.
  writeFileSync(join(project, 'pyproject.toml'), read(project, 'pyproject.toml') + '\n[tool.uv.build-backend]\nmodule-name = "mine"\n');
  const elsewhere = JSON.parse(run(['add', 'switch', '--registry', registry, '--dry-run', '--json'], project));
  assert.deepEqual(elsewhere.files, ['src/mine/locales/en.toml', 'src/mine/locales/fr.toml', 'src/mine/qml/AppStyle/Switch.qml', 'src/mine/qml/AppStyle/qmldir', 'src/mine/theme.py']);
  rmSync(src, { recursive: true, force: true });
});

test('NuGet: packages read from a project file and Directory.Packages.props, compared, added, and NuGet ranges', async () => {
  const { accepts } = await import('../dist/native.js');
  const { addNugetPackages, componentNugetPackages, requestedVersion } = await import('../dist/nuget.js');
  assert.ok(accepts('[2.7.0,3.0.0)', '2.9.1'));
  assert.ok(!accepts('[2.7.0,3.0.0)', '3.0.0'));
  assert.ok(!accepts('(2.7.0,3.0.0]', '2.7.0'));
  assert.ok(accepts('[2.7.0,)', '9.0.0'));
  assert.ok(accepts('[2.7.0]', '2.7.0') && !accepts('[2.7.0]', '2.7.1'));

  const props = '<Project>\n  <PropertyGroup>\n    <ManagePackageVersionsCentrally>true</ManagePackageVersionsCentrally>\n  </PropertyGroup>\n  <ItemGroup>\n    <PackageVersion Include="Microsoft.WindowsAppSDK" Version="2.7.0" />\n    <!-- @bodyshell:if component:chart -->\n    <PackageVersion Include="LiveChartsCore" Version="2.0.1" />\n    <!-- @bodyshell:end -->\n  </ItemGroup>\n</Project>\n';
  const csproj = '<Project Sdk="Microsoft.NET.Sdk">\n  <ItemGroup>\n    <PackageReference Include="Microsoft.WindowsAppSDK" />\n    <!-- @bodyshell:if component:chart -->\n    <PackageReference Include="LiveChartsCore" />\n    <PackageReference Include="SkiaSharp" Version="3.1.0" />\n    <!-- @bodyshell:end -->\n  </ItemGroup>\n</Project>\n';
  assert.deepEqual([...componentNugetPackages([csproj], [props])], [['chart', [{ name: 'LiveChartsCore', version: '2.0.1' }, { name: 'SkiaSharp', version: '3.1.0' }]]]);
  assert.equal(requestedVersion(csproj, props, 'microsoft.windowsappsdk'), '2.7.0');
  assert.equal(requestedVersion('<Project>\n  <PackageReference Include="A" VersionOverride="1.2.3" />\n</Project>\n', null, 'A'), '1.2.3');
  assert.equal(requestedVersion(csproj, null, 'Nothing'), undefined);
  // A version that names an MSBuild property (Avalonia's templates write $(AvaloniaVersion)), set in either file.
  const viaProperty = '<Project>\n  <PropertyGroup>\n    <AvaloniaVersion>12.1.4</AvaloniaVersion>\n  </PropertyGroup>\n  <ItemGroup>\n    <PackageReference Include="Avalonia" Version="$(AvaloniaVersion)" />\n  </ItemGroup>\n</Project>\n';
  assert.equal(requestedVersion(viaProperty, null, 'Avalonia'), '12.1.4');
  assert.equal(requestedVersion('<Project>\n  <PackageReference Include="Avalonia" />\n</Project>\n', props.replace('Version="2.7.0"', 'Version="$(AvaloniaVersion)"').replace('Microsoft.WindowsAppSDK', 'Avalonia').replace('</PropertyGroup>', '  <AvaloniaVersion>12.1.4</AvaloniaVersion>\n  </PropertyGroup>'), 'Avalonia'), '12.1.4');
  assert.equal(requestedVersion(viaProperty.replace(/ *<AvaloniaVersion>.*\n/, ''), null, 'Avalonia'), '$(AvaloniaVersion)');

  // Central package management: the reference in the project file, its version in Directory.Packages.props.
  const chart = { name: 'LiveChartsCore', version: '2.0.1' };
  const central = addNugetPackages(csproj.replace(/ *<!--.*\n|.*LiveCharts.*\n|.*SkiaSharp.*\n/g, ''), props.replace(/ *<!--.*\n|.*LiveCharts.*\n/g, ''), [chart, { name: 'microsoft.windowsappsdk', version: '9' }]);
  assert.deepEqual(central.added, ['LiveChartsCore']);
  assert.equal(central.csproj, '<Project Sdk="Microsoft.NET.Sdk">\n  <ItemGroup>\n    <PackageReference Include="Microsoft.WindowsAppSDK" />\n    <PackageReference Include="LiveChartsCore" />\n  </ItemGroup>\n</Project>\n');
  assert.match(central.props, /<PackageVersion Include="Microsoft.WindowsAppSDK" Version="2.7.0" \/>\n    <PackageVersion Include="LiveChartsCore" Version="2.0.1" \/>\n/);
  assert.deepEqual(addNugetPackages(central.csproj, central.props, [chart]).added, []);
  // Without it, the version on the reference; with no reference yet, an ItemGroup of its own; CRLF kept.
  const plain = addNugetPackages('<Project Sdk="Microsoft.NET.Sdk">\r\n  <PropertyGroup>\r\n    <OutputType>WinExe</OutputType>\r\n  </PropertyGroup>\r\n</Project>\r\n', null, [chart]);
  assert.equal(plain.csproj, '<Project Sdk="Microsoft.NET.Sdk">\r\n  <PropertyGroup>\r\n    <OutputType>WinExe</OutputType>\r\n  </PropertyGroup>\r\n\r\n  <ItemGroup>\r\n    <PackageReference Include="LiveChartsCore" Version="2.0.1" />\r\n  </ItemGroup>\r\n</Project>\r\n');
  assert.equal(addNugetPackages('<Project />', null, [chart]), null);
});

test('check compares the NuGet packages a component declares with its blocks of the .csproj and Directory.Packages.props', () => {
  const dir = copyFixture();
  const manifestPath = join(dir, 'templates/kit/bodyshell.template.json');
  const manifest = JSON.parse(read(manifestPath));
  const save = () => writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  const fails = (pattern) => assert.throws(() => run(['check', '--source', dir, '--stack', 'kit']), (e) => pattern.test(e.stdout));
  writeFileSync(join(dir, 'templates/kit/Directory.Packages.props'), '<Project>\n  <ItemGroup>\n    <!-- @bodyshell:if component:slider -->\n    <PackageVersion Include="CommunityToolkit.Mvvm" Version="8.4.0" />\n    <!-- @bodyshell:end -->\n  </ItemGroup>\n</Project>\n');
  writeFileSync(join(dir, 'templates/kit/Kit.csproj'), '<Project Sdk="Microsoft.NET.Sdk">\n  <ItemGroup>\n    <!-- @bodyshell:if component:slider -->\n    <PackageReference Include="CommunityToolkit.Mvvm" />\n    <!-- @bodyshell:end -->\n  </ItemGroup>\n</Project>\n');
  manifest.components.items.slider.packages.nuget = [{ name: 'communitytoolkit.mvvm', version: '8.4.0' }];
  save();
  assert.doesNotMatch(run(['check', '--source', dir, '--stack', 'kit']), /E5/);
  manifest.components.items.slider.packages.nuget = [{ name: 'CommunityToolkit.Mvvm', version: '8.3.0' }];
  save();
  fails(/E5 component "slider": package "CommunityToolkit.Mvvm" is declared as CommunityToolkit.Mvvm 8\.3\.0, its block of the \.csproj and Directory\.Packages\.props says CommunityToolkit.Mvvm 8\.4\.0/);
  delete manifest.components.items.slider.packages.nuget;
  save();
  fails(/E5 component "slider": package "CommunityToolkit.Mvvm" of its block of the \.csproj and Directory\.Packages\.props is not declared in components\.items\.slider\.packages\.nuget/);
  rmSync(dir, { recursive: true, force: true });
});

test('add installs NuGet items into a .NET project: the version its .csproj asks for, its packages, once', () => {
  const validate = validator(join(here, '..', 'schema'));
  const src = copyFixture();
  run(['registry', '--source', src]);
  const registry = join(src, 'registry', 'kit');
  // The kit's items, as if written for a NuGet toolkit.
  const toolkit = { crate: 'Microsoft.WindowsAppSDK', version: '[2.7.0,3.0.0)', ecosystem: 'nuget' };
  for (const name of ['base', 'button', 'slider', 'stepper']) {
    const item = JSON.parse(read(registry, `${name}.json`));
    item.toolkit = toolkit;
    delete item.packages;
    if (name === 'slider') item.packages = { nuget: [{ name: 'CommunityToolkit.Mvvm', version: '8.4.0' }] };
    writeFileSync(join(registry, `${name}.json`), JSON.stringify(item));
    assert.deepEqual(validate(item, 'registry-item.native.schema.json'), [], name);
  }
  const solution = join(src, 'solution');
  const project = join(solution, 'App');
  mkdirSync(join(project, 'src', 'controls'), { recursive: true });
  writeFileSync(join(project, 'src', 'controls', 'mod.rs'), '// Our own controls.\n');
  const error = (args) => {
    let out;
    assert.throws(() => run([...args, '--json'], project), (e) => ((out = JSON.parse(e.stdout)), true));
    return out.error;
  };
  assert.match(error(['add', join(registry, 'slider.json')]).hint, /folder of the project file/);
  writeFileSync(join(project, 'App.csproj'), '<Project Sdk="Microsoft.NET.Sdk">\n  <ItemGroup>\n    <PackageReference Include="Microsoft.WindowsAppSDK" />\n  </ItemGroup>\n</Project>\n');
  writeFileSync(join(solution, 'Directory.Packages.props'), '<Project>\n  <PropertyGroup>\n    <ManagePackageVersionsCentrally>true</ManagePackageVersionsCentrally>\n  </PropertyGroup>\n  <ItemGroup>\n    <PackageVersion Include="Microsoft.WindowsAppSDK" Version="1.8.2" />\n  </ItemGroup>\n</Project>\n');
  assert.equal(error(['add', 'slider', '--registry', registry]).code, 'E_TOOLKIT_VERSION');
  writeFileSync(join(solution, 'Directory.Packages.props'), read(solution, 'Directory.Packages.props').replace('1.8.2', '2.7.0'));

  const first = JSON.parse(run(['add', 'slider', '--registry', registry, '--json'], project));
  assert.deepEqual(validate(first, 'add.schema.json'), []);
  assert.deepEqual(first.native.toolkit, { crate: 'Microsoft.WindowsAppSDK', version: '2.7.0' });
  assert.deepEqual(first.native.nuget, ['CommunityToolkit.Mvvm']);
  assert.ok(first.files.includes('App.csproj') && first.files.includes('../Directory.Packages.props'));
  assert.match(read(project, 'App.csproj'), /<PackageReference Include="Microsoft.WindowsAppSDK" \/>\n    <PackageReference Include="CommunityToolkit.Mvvm" \/>\n/);
  assert.match(read(solution, 'Directory.Packages.props'), /Version="2.7.0" \/>\n    <PackageVersion Include="CommunityToolkit.Mvvm" Version="8.4.0" \/>\n/);
  const second = JSON.parse(run(['add', 'slider', '--registry', registry, '--json'], project));
  assert.deepEqual([second.present, second.files], [['slider'], []]);
  rmSync(src, { recursive: true, force: true });
});

test("a native registry of a NuGet toolkit: files in the project's folder, named by its root namespace; add fills it", () => {
  const validate = validator(join(here, '..', 'schema'));
  assert.deepEqual(validate(JSON.parse(read(fixture, 'templates/netkit/bodyshell.template.json')), 'bodyshell.template.schema.json'), []);
  const src = copyFixture();
  run(['registry', '--source', src]);
  const registry = join(src, 'registry', 'netkit');
  const item = (name) => JSON.parse(read(registry, `${name}.json`));
  for (const name of ['base', 'badge', 'chip']) assert.deepEqual(validate(item(name), 'registry-item.native.schema.json'), [], name);
  // Targets from the folder of the project file; the namespace as {pascal}.
  assert.deepEqual(item('base').files.map((f) => f.target), ['Styles/Theme.xaml', 'Services/Localizer.cs']);
  assert.match(item('base').files[1].content, /^namespace \{pascal\}\.Services;$/m);
  const chip = item('chip');
  assert.deepEqual(chip.files.map((f) => f.target), ['Controls/Chip.cs', 'Styles/Chip.xaml']);
  assert.match(chip.files[0].content, /^using \{pascal\}\.Services;\n\nnamespace \{pascal\}\.Controls;$/m);
  assert.deepEqual(chip.register, [{ file: 'App.xaml', anchor: '<XamlControlsResources xmlns="using:Microsoft.UI.Xaml.Controls" />', line: '                <ResourceDictionary Source="Styles/Chip.xaml" />' }]);
  assert.deepEqual(chip.packages, { nuget: [{ name: 'CommunityToolkit.WinUI.Controls.Primitives', version: '8.2.0' }] });
  // A component that is the toolkit's own control in the base's theme carries no file of the base.
  assert.deepEqual(item('badge').files, []);
  assert.match(item('badge').docs, /^Badge comes with the base item: it is in Styles\/Theme\.xaml\./);

  // Installed into a project whose root namespace is not its file's name.
  const project = join(src, 'other');
  mkdirSync(project);
  writeFileSync(join(project, 'Other.csproj'), '<Project Sdk="Microsoft.NET.Sdk">\n  <PropertyGroup>\n    <RootNamespace>Acme.Other</RootNamespace>\n  </PropertyGroup>\n  <ItemGroup>\n    <PackageReference Include="Microsoft.WindowsAppSDK" Version="2.8.1" />\n  </ItemGroup>\n</Project>\n');
  writeFileSync(join(project, 'App.xaml'), '<Application>\n    <Application.Resources>\n        <ResourceDictionary>\n            <ResourceDictionary.MergedDictionaries>\n                <XamlControlsResources xmlns="using:Microsoft.UI.Xaml.Controls" />\n            </ResourceDictionary.MergedDictionaries>\n        </ResourceDictionary>\n    </Application.Resources>\n</Application>\n');
  const first = JSON.parse(run(['add', 'chip', 'badge', '--registry', registry, '--json'], project));
  assert.deepEqual(first.native.toolkit, { crate: 'Microsoft.WindowsAppSDK', version: '2.8.1' });
  assert.deepEqual(first.files, ['App.xaml', 'Controls/Chip.cs', 'Other.csproj', 'Services/Localizer.cs', 'Strings/en-US/Resources.resw', 'Strings/fr-FR/Resources.resw', 'Styles/Chip.xaml', 'Styles/Theme.xaml']);
  assert.match(read(project, 'Controls', 'Chip.cs'), /^using Acme\.Other\.Services;\n\nnamespace Acme\.Other\.Controls;$/m);
  assert.match(read(project, 'App.xaml'), /<XamlControlsResources xmlns="using:Microsoft.UI.Xaml.Controls" \/>\n {16}<ResourceDictionary Source="Styles\/Chip.xaml" \/>\n/);
  assert.match(read(project, 'Other.csproj'), /<PackageReference Include="CommunityToolkit.WinUI.Controls.Primitives" Version="8.2.0" \/>/);
  const second = JSON.parse(run(['add', 'chip', 'badge', '--registry', registry, '--json'], project));
  assert.deepEqual([second.present, second.files], [['chip', 'badge'], []]);

  // An item's file may name the app only by its namespace: its display name cannot be filled.
  const xaml = join(src, 'templates/netkit/src/NetKit/Styles/Chip.xaml');
  writeFileSync(xaml, read(xaml).replace('<Style', '<x:String x:Key="Who"><value>Net Kit</value></x:String>\n    <Style'));
  assert.throws(() => run(['registry', '--source', src]), (e) => /Chip\.xaml holds "<value>Net Kit<\/value>", which a project names <value>\{name\}<\/value>/.test(e.stdout));
  rmSync(src, { recursive: true, force: true });
});

test('a native registry reads .resw texts by name, and add merges them into the project\'s own, or makes the file', () => {
  const src = copyFixture();
  run(['registry', '--source', src]);
  const registry = join(src, 'registry', 'netkit');
  const item = (name) => JSON.parse(read(registry, `${name}.json`));
  // The base: of its .resw files, the texts its code shows by name; a component: the texts of its blocks.
  assert.deepEqual(item('base').messages, [
    { language: 'en-US', target: 'Strings/en-US/Resources.resw', texts: { 'app.title': 'Net Kit' } },
    { language: 'fr-FR', target: 'Strings/fr-FR/Resources.resw', texts: { 'app.title': 'Net Kit' } },
  ]);
  assert.deepEqual(item('chip').messages.map((m) => [m.language, m.texts]), [['en-US', { 'chip.remove': 'Remove {0} & go' }], ['fr-FR', { 'chip.remove': 'Retirer {0} & partir' }]]);

  const project = join(src, 'other');
  mkdirSync(join(project, 'Strings', 'en-US'), { recursive: true });
  writeFileSync(join(project, 'Other.csproj'), '<Project Sdk="Microsoft.NET.Sdk">\n  <ItemGroup>\n    <PackageReference Include="Microsoft.WindowsAppSDK" Version="2.7.0" />\n  </ItemGroup>\n</Project>\n');
  writeFileSync(join(project, 'App.xaml'), '<XamlControlsResources xmlns="using:Microsoft.UI.Xaml.Controls" />\n');
  const own = '<?xml version="1.0" encoding="utf-8"?>\r\n<root>\r\n    <data name="app.title" xml:space="preserve">\r\n        <value>Mine</value>\r\n    </data>\r\n</root>\r\n';
  writeFileSync(join(project, 'Strings', 'en-US', 'Resources.resw'), own);
  const first = JSON.parse(run(['add', 'chip', '--registry', registry, '--json'], project));
  assert.equal(first.native.texts, 3);
  // The project's own text is kept, the new one goes before </root> in its indentation and line endings.
  assert.equal(read(project, 'Strings', 'en-US', 'Resources.resw'), own.replace('</root>', '    <data name="chip.remove" xml:space="preserve">\r\n        <value>Remove {0} &amp; go</value>\r\n    </data>\r\n</root>'));
  // A file the project lacks is made, with the headers a .resw file starts with.
  const fr = read(project, 'Strings', 'fr-FR', 'Resources.resw');
  assert.match(fr, /^<\?xml version="1.0" encoding="utf-8"\?>\n<root>\n  <resheader name="resmimetype">\n    <value>text\/microsoft-resx<\/value>\n  <\/resheader>\n/);
  assert.match(fr, /<\/resheader>\n  <data name="app.title" xml:space="preserve">\n    <value>Net Kit<\/value>\n  <\/data>\n  <data name="chip.remove" xml:space="preserve">\n    <value>Retirer \{0\} &amp; partir<\/value>\n  <\/data>\n<\/root>\n$/);
  const second = JSON.parse(run(['add', 'chip', '--registry', registry, '--json'], project));
  assert.deepEqual([second.present, second.files], [['chip'], []]);

  // A resource that is not a text cannot be carried.
  const resw = join(src, 'templates/netkit/src/NetKit/Strings/fr-FR/Resources.resw');
  writeFileSync(resw, read(resw).replace('<data name="chip.remove" xml:space="preserve">', '<data name="chip.icon" type="System.Resources.ResXFileRef, System.Windows.Forms"><value>icon.png</value></data>\n  <data name="chip.remove" xml:space="preserve">'));
  assert.throws(() => run(['registry', '--source', src]), (e) => /chip: src\/NetKit\/Strings\/fr-FR\/Resources\.resw: "chip\.icon" is not a text/.test(e.stdout));
  rmSync(src, { recursive: true, force: true });
});

test("a native registry of a Dart SDK: the version pubspec.yaml's environment asks for, the package named {snake}; add fills it", () => {
  const validate = validator(join(here, '..', 'schema'));
  assert.deepEqual(validate(JSON.parse(read(fixture, 'templates/dartkit/bodyshell.template.json')), 'bodyshell.template.schema.json'), []);
  const src = copyFixture();
  run(['registry', '--source', src]);
  const registry = join(src, 'registry', 'dartkit');
  const item = (name) => JSON.parse(read(registry, `${name}.json`));
  for (const name of ['base', 'badge', 'chip-row']) assert.deepEqual(validate(item(name), 'registry-item.native.schema.json'), [], name);
  assert.deepEqual(item('base').toolkit, { crate: 'dart', version: '^3.11.4', ecosystem: 'pub' });
  assert.deepEqual(item('base').files.map((f) => f.target), ['lib/theme/app_theme.dart']);
  // The test imports the package by its name, left as {snake}; a widget is the toolkit's own in the base's theme.
  const chips = item('chip-row');
  assert.deepEqual(chips.files.map((f) => f.target), ['lib/widgets/chip_row.dart', 'test/chip_row_test.dart']);
  assert.match(chips.files[1].content, /^import 'package:\{snake\}\/widgets\/chip_row\.dart';$/m);
  assert.deepEqual(item('badge').files, []);

  // Installed into a package as `flutter create` makes one: the SDK by the lowest version its constraint takes.
  const project = join(src, 'other');
  mkdirSync(project);
  writeFileSync(join(project, 'pubspec.yaml'), "name: other_app\ndescription: \"A new Flutter project.\"\n\nenvironment:\n  sdk: '>=3.12.0 <4.0.0'\n\ndependencies:\n  flutter:\n    sdk: flutter\n");
  const first = JSON.parse(run(['add', 'chip-row', 'badge', '--registry', registry, '--json'], project));
  assert.deepEqual(first.native.toolkit, { crate: 'dart', version: '3.12.0' });
  assert.deepEqual(first.files, ['lib/theme/app_theme.dart', 'lib/widgets/chip_row.dart', 'test/chip_row_test.dart']);
  assert.match(read(project, 'test', 'chip_row_test.dart'), /^import 'package:other_app\/widgets\/chip_row\.dart';$/m);
  const second = JSON.parse(run(['add', 'chip-row', 'badge', '--registry', registry, '--json'], project));
  assert.deepEqual([second.present, second.files], [['chip-row', 'badge'], []]);

  // A Dart SDK the items are not written for, or none, stops the install.
  writeFileSync(join(project, 'pubspec.yaml'), 'name: other_app\nenvironment:\n  sdk: ^2.19.0\n');
  assert.throws(() => run(['add', 'chip-row', '--registry', registry, '--json'], project), (e) => /E_TOOLKIT_VERSION/.test(e.stdout));
  writeFileSync(join(project, 'pubspec.yaml'), 'name: other_app\n');
  assert.throws(() => run(['add', 'chip-row', '--registry', registry, '--json'], project), (e) => /E_TOOLKIT_MISSING/.test(e.stdout));

  // An item's file may name the app only by its package's name: its display name cannot be filled.
  const test = join(src, 'templates/dartkit/test/chip_row_test.dart');
  writeFileSync(test, `${read(test)}// Dart Kit\n`);
  assert.throws(() => run(['registry', '--source', src]), (e) => /chip_row_test\.dart holds "Dart Kit", which a project names \{name\}: an item's file may name the app only by its package's name \(\{snake\}\)/.test(e.stdout));
  rmSync(src, { recursive: true, force: true });
});

test('npm: ranges, the lowest version a range takes, the packages files import, and those added to package.json', async () => {
  const { addNpmPackages, importedPackages, npmAccepts, npmDependencies, npmLowest, npmRange } = await import('../dist/npm.js');
  for (const [range, version] of [['^8.0.0', '8.4.1'], ['^0.2.3', '0.2.9'], ['~8.1.2', '8.1.9'], ['8.x', '8.9.0'], ['8', '8.0.0'], ['>=8.0.0 <9', '8.2.0'], ['>= 8.0.0', '9.1.0'], ['7.0.0 - 8.4.0', '8.4.0'], ['^7.0.0 || ^8.0.0', '8.0.3'], ['8.0.0', '8.0.0'], ['*', '1.2.3']]) {
    assert.ok(npmAccepts(range, version), `${range} takes ${version}`);
  }
  for (const [range, version] of [['^8.0.0', '9.0.0'], ['^8.1.0', '8.0.9'], ['^0.2.3', '0.3.0'], ['^0.0.3', '0.0.4'], ['~8.1.2', '8.2.0'], ['8.0.0', '8.0.1'], ['>8.0.0', '8.0.0'], ['<8', '8.0.0'], ['latest', '8.0.0'], ['^8.0.0', 'next']]) {
    assert.ok(!npmAccepts(range, version), `${range} refuses ${version}`);
  }
  assert.deepEqual(['^8.0.0', '~8.1', '>=8.0.0 <9', '8.2.1', '^7.1.0 || ^8.0.0', '8.x', '>8.0.0'].map(npmLowest), ['8.0.0', '8.1.0', '8.0.0', '8.2.1', '7.1.0', '8.0.0', '8.0.1']);
  assert.deepEqual(['*', '<9', 'latest', 'workspace:*', 'github:vadimdemedes/ink'].map(npmLowest), [null, null, null, null, null]);

  const pkg = '{\n\t"name": "app",\n\t"devDependencies": {\n\t\t"ink": "^8.1.0",\n\t\t"typescript": "~6.0.3"\n\t},\n\t"peerDependencies": {\n\t\t"react": ">=19"\n\t}\n}\n';
  assert.deepEqual([npmRange(pkg, 'ink'), npmRange(pkg, 'react'), npmRange(pkg, 'chalk'), npmRange('not json', 'ink')], ['^8.1.0', '>=19', undefined, undefined]);
  assert.deepEqual([...npmDependencies(pkg)], []);
  // A package a list names already is left alone; the dependencies are made before the other lists, in npm's order,
  // and the file keeps its tabs.
  const added = addNpmPackages(pkg, [{ name: 'react', version: '^19.3.1' }, { name: 'figures', version: '^6.1.0' }, { name: 'chalk', version: '^5.6.0' }]);
  assert.deepEqual(added.added, ['figures', 'chalk']);
  assert.equal(added.text, '{\n\t"name": "app",\n\t"dependencies": {\n\t\t"chalk": "^5.6.0",\n\t\t"figures": "^6.1.0"\n\t},\n\t"devDependencies": {\n\t\t"ink": "^8.1.0",\n\t\t"typescript": "~6.0.3"\n\t},\n\t"peerDependencies": {\n\t\t"react": ">=19"\n\t}\n}\n');
  assert.deepEqual(addNpmPackages(added.text, [{ name: 'chalk', version: '^6' }]), { text: added.text, added: [] });
  // Line endings kept, the dependencies where they are.
  assert.equal(addNpmPackages('{\r\n  "dependencies": {\r\n    "ink": "^8.0.0"\r\n  },\r\n  "name": "app"\r\n}', [{ name: 'a', version: '1.0.0' }]).text, '{\r\n  "dependencies": {\r\n    "a": "1.0.0",\r\n    "ink": "^8.0.0"\r\n  },\r\n  "name": "app"\r\n}');
  assert.equal(addNpmPackages('[]', [{ name: 'a', version: '1.0.0' }]), null);

  // The packages a component's files import: not the template's own files, nor Node's modules.
  const template = join(fixture, 'templates', 'nodekit');
  assert.deepEqual(importedPackages(template, ['src/components/badge.tsx', 'src/i18n/en.ts', 'package.json']), ['figures', 'ink']);
  assert.deepEqual(importedPackages(template, ['src/ui.tsx', 'src/i18n/index.ts']), ['ink', 'react']);
});

test('a TypeScript catalogue: its texts read by key, and those it lacks added before the line that closes its object', async () => {
  const { mergeTsTexts, quoteTs, tsTexts } = await import('../dist/native.js');
  const en = "// The texts.\n\nexport const en = {\n  // The app\n  'app.title': 'Mine',\n  plain: \"It's here\", // a note\n  'app.path': 'C:\\\\temp \\u00e9',\n} satisfies Record<string, string>;\n\nexport type MessageKey = keyof typeof en;\n";
  assert.deepEqual([...tsTexts(en)], [['app.title', 'Mine'], ['plain', "It's here"], ['app.path', 'C:\\temp é']]);
  assert.deepEqual([quoteTs('plain'), quoteTs("it's"), quoteTs('say "it\'s"'), quoteTs('a\\b\nc')], ["'plain'", '"it\'s"', "'say \"it\\'s\"'", "'a\\\\b\\nc'"]);
  const merged = mergeTsTexts(en, { 'app.title': 'Theirs', 'tag.remove': "Remove the tag's label", 'tag.empty': 'No tag' });
  assert.equal(merged.added, 2);
  assert.equal(merged.text, en.replace('} satisfies', "  'tag.remove': \"Remove the tag's label\",\n  'tag.empty': 'No tag',\n} satisfies"));
  assert.deepEqual(mergeTsTexts(merged.text, { 'tag.empty': 'None' }), { text: merged.text, added: 0 });
  // An empty object, as the base item brings it; line endings kept; no object to add to.
  assert.equal(mergeTsTexts('export const fr: Messages = {\r\n};\r\n', { a: 'b' }).text, "export const fr: Messages = {\r\n  'a': 'b',\r\n};\r\n");
  assert.equal(mergeTsTexts('export const fr = load();\n', { a: 'b' }), null);
});

test('a TypeScript catalogue in groups: texts keyed by their dotted path, and added into their groups, made when missing', async () => {
  const { isNestedTs, mergeTsTexts, tsTexts } = await import('../dist/native.js');
  const en = [
    'export const en = {',
    '  pages: {',
    '    home: "Home",',
    '    count: (n: number) => `${n} pages`,',
    '    sum: (a: number) => {',
    '      return `${a}`;',
    '    },',
    '  },',
    '  // What the components say',
    '  ui: {',
    '    dialog: {',
    '      close: "Close",',
    '    },',
    '  },',
    '};',
    '',
  ].join('\n');
  assert.ok(isNestedTs(en));
  assert.ok(!isNestedTs("export const en = {\n  'a.b': 'c',\n};\n"));
  // A function's body holds no text, and its closing line does not close the group around it.
  assert.deepEqual([...tsTexts(en)], [['pages.home', 'Home'], ['ui.dialog.close', 'Close']]);
  const merged = mergeTsTexts(en, { 'ui.dialog.close': 'Shut', 'ui.confirm.cancel': "Don't", 'ui.dialog.title': 'Title', 'pages.about': 'About', top: 'Top' }, true);
  assert.equal(merged.added, 4);
  assert.equal(
    merged.text,
    en
      .replace('    },\n  },\n  // What', '    },\n    about: "About",\n  },\n  // What')
      .replace('      close: "Close",\n    },\n  },\n};', '      close: "Close",\n      title: "Title",\n    },\n    confirm: {\n      cancel: "Don\'t",\n    },\n  },\n  top: "Top",\n};'),
  );
  assert.deepEqual(mergeTsTexts(merged.text, { 'ui.confirm.cancel': 'No' }, true), { text: merged.text, added: 0 });
  // An empty object, as the base item brings it: the groups are made, in double quotes, a key that is no name quoted.
  assert.equal(
    mergeTsTexts('import type { en } from "./en";\r\n\r\nexport const fr: typeof en = {\r\n};\r\n', {'ui.toast.close': 'Fermer', 'ui.x-y.z': 'a' }, true).text,
    'import type { en } from "./en";\r\n\r\nexport const fr: typeof en = {\r\n  ui: {\r\n    toast: {\r\n      close: "Fermer",\r\n    },\r\n    "x-y": {\r\n      z: "a",\r\n    },\r\n  },\r\n};\r\n',
  );

  // A style sheet's imports name packages too.
  const { importedPackages } = await import('../dist/npm.js');
  const dir = tmp();
  writeFileSync(join(dir, 'theme.css'), '@import "tw-animate-css";\n@import "./other.css";\n@import url("@fontsource/inter/400.css");\n');
  writeFileSync(join(dir, 'other.css'), '');
  assert.deepEqual(importedPackages(dir, ['theme.css']), ['@fontsource/inter', 'tw-animate-css']);
  rmSync(dir, { recursive: true, force: true });
});

test("an npm toolkit: the template's package.json gives the items' range, or pins a version that range takes", () => {
  const src = copyFixture();
  const pkgPath = join(src, 'templates', 'nodekit', 'package.json');
  const pin = (range) => writeFileSync(pkgPath, read(pkgPath).replace(/"ink": "[^"]*"/, `"ink": "${range}"`));
  pin('8.2.1');
  assert.match(run(['registry', '--source', src]), /nodekit: 3 components and their pages written/);
  for (const range of ['9.0.0', '^8.1.0']) {
    pin(range);
    assert.throws(() => run(['registry', '--source', src]), (e) => `${e.stderr}${e.stdout}`.includes(`package.json asks for ink ${range}, components.registry.toolkit says ^8.0.0`));
  }
  rmSync(src, { recursive: true, force: true });
});

test('a component found in its folder keeps the packages its manifest declares, which its native item carries', async () => {
  const { loadCatalog } = await import('../dist/components.js');
  const dir = join(here, '..', '..', '..', 'templates', 'angular');
  const manifest = JSON.parse(read(dir, 'bodyshell.template.json'));
  const declared = manifest.components.items.button.packages;
  assert.ok(declared.npm.some((p) => p.name === 'cn'));
  assert.deepEqual(loadCatalog(manifest, dir).components.get('button').packages, declared);
  assert.deepEqual(JSON.parse(read(here, '..', '..', '..', 'registry', 'angular', 'button.json')).packages, declared);
});

test('a Node project on Bun is told Bun\'s commands', async () => {
  const { addPackageCommand, nodeInstaller } = await import('../dist/npm.js');
  const dir = mkdtempSync(join(tmpdir(), 'bodyshell-bun-'));
  const pkg = (fields) => writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'app', ...fields }));
  try {
    assert.equal(nodeInstaller(dir), 'npm');
    pkg({});
    assert.equal(nodeInstaller(dir), 'npm');
    pkg({ engines: { bun: '>=1.3.14' } });
    assert.equal(nodeInstaller(dir), 'bun');
    pkg({ packageManager: 'bun@1.4.5' });
    assert.equal(nodeInstaller(dir), 'bun');
    pkg({ packageManager: 'npm@11.0.0' });
    assert.equal(nodeInstaller(dir), 'npm');
    for (const lock of ['bun.lock', 'bun.lockb']) {
      writeFileSync(join(dir, lock), '');
      assert.equal(nodeInstaller(dir), 'bun');
      rmSync(join(dir, lock));
    }
    assert.equal(addPackageCommand('bun', '@opentui/core', '0.9.13'), 'bun add "@opentui/core@0.9.13"');
    assert.equal(addPackageCommand('npm', 'ink', '^8.0.0'), 'npm install "ink@^8.0.0"');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('check compares the npm packages a component declares with those its files import', () => {
  const dir = copyFixture();
  const manifestPath = join(dir, 'templates/nodekit/bodyshell.template.json');
  const manifest = JSON.parse(read(manifestPath));
  const save = () => writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  // The fixture is too small for the whole checklist: only its E5 lines are read.
  const e5 = () => {
    let out;
    try {
      out = run(['check', '--source', dir, '--stack', 'nodekit']);
    } catch (e) {
      out = e.stdout;
    }
    return out.split('\n').filter((l) => l.includes(' E5 ')).map((l) => l.trim());
  };
  assert.deepEqual(e5(), []);
  manifest.components.items.badge.packages.npm = [{ name: 'figures', version: '^6.0.0' }];
  manifest.components.items['tag-row'].packages = { npm: [{ name: 'chalk', version: '^5.6.0' }] };
  save();
  assert.deepEqual(e5(), [
    '✗ E5 component "badge": npm package "figures" is declared as ^6.0.0, the dependencies of package.json say ^6.1.0',
    '✗ E5 component "tag-row": npm package "chalk" is declared but not in the dependencies of package.json',
    '✗ E5 component "tag-row": npm package "chalk" is declared but none of its files imports it',
  ]);
  delete manifest.components.items.badge.packages;
  delete manifest.components.items['tag-row'].packages;
  delete manifest.components.registry.base.packages;
  save();
  assert.deepEqual(e5(), [
    '✗ E5 the base item: its files import the npm package "react", which is not declared in components.registry.base.packages.npm',
    '✗ E5 component "badge": its files import the npm package "figures", which is not declared in components.items.badge.packages.npm',
  ]);
  rmSync(dir, { recursive: true, force: true });
});

test('a native registry of an npm toolkit: TypeScript texts, a component found by the file it imports; add installs it into a Node project', () => {
  const validate = validator(join(here, '..', 'schema'));
  assert.deepEqual(validate(JSON.parse(read(fixture, 'templates/nodekit/bodyshell.template.json')), 'bodyshell.template.schema.json'), []);
  const src = copyFixture();
  assert.match(run(['registry', '--source', src]), /nodekit: 3 components and their pages written/);
  const registry = join(src, 'registry', 'nodekit');
  const item = (name) => JSON.parse(read(registry, `${name}.json`));
  for (const name of ['base', 'badge', 'tag-row']) assert.deepEqual(validate(item(name), 'registry-item.native.schema.json'), [], name);
  assert.deepEqual(item('base').toolkit, { crate: 'ink', version: '^8.0.0', ecosystem: 'npm' });
  // The base: its catalogues as files, their objects holding the one text its code shows; its npm package.
  const base = item('base');
  assert.deepEqual(base.files.map((f) => f.target), ['src/ui.tsx', 'src/i18n/index.ts', 'src/i18n/en.ts', 'src/i18n/fr.ts']);
  assert.equal(base.files[2].content, "// Every text in English, the reference.\n\nexport const en = {\n  'base.footer': 'Made with care',\n} satisfies Record<string, string>;\n\nexport type MessageKey = keyof typeof en;\nexport type Messages = Record<MessageKey, string>;\n");
  assert.equal(base.files[3].content, "// Every text in French, with the keys of en.ts.\n\nimport type { Messages } from './en.js';\n\nexport const fr: Messages = {\n  'base.footer': 'Fait avec soin',\n};\n");
  assert.deepEqual([base.packages, base.messages], [{ npm: [{ name: 'react', version: '^19.3.1' }] }, undefined]);
  // A component: its texts by key in both catalogues, no line of registration, its npm package; one that imports
  // another's file ("./badge.js", which is badge.tsx) needs it.
  const badge = item('badge');
  assert.deepEqual(badge.messages, [
    { language: 'en', target: 'src/i18n/en.ts', texts: { 'badge.count': '{count} new' } },
    { language: 'fr', target: 'src/i18n/fr.ts', texts: { 'badge.count': '{count} nouveaux' } },
  ]);
  assert.deepEqual([badge.packages, badge.register, badge.registryDependencies], [{ npm: [{ name: 'figures', version: '^6.1.0' }] }, undefined, ['base']]);
  const row = item('tag-row');
  assert.deepEqual([row.registryDependencies, row.files.map((f) => f.target)], [['base', 'badge'], ['src/components/tag-row.tsx']]);
  assert.deepEqual(row.messages[1].texts, { 'tag.remove': "Retirer le libellé de l'étiquette", 'tag.empty': 'Aucune étiquette' });
  assert.match(read(registry, 'docs', 'badge.md'), /the npm package `figures` \^6\.1\.0\n- 1 text in `src\/i18n\/en\.ts`/);

  // Installed into a Node package: the toolkit by the lowest version the range of package.json takes.
  const project = join(src, 'other');
  mkdirSync(project);
  const pkg = (ink) => writeFileSync(join(project, 'package.json'), `{\n  "name": "other",\n  "type": "module"${ink ? `,\n  "dependencies": {\n    "ink": "${ink}"\n  }` : ''}\n}\n`);
  const error = (args) => {
    let out;
    assert.throws(() => run([...args, '--json'], project), (e) => ((out = JSON.parse(e.stdout)), true));
    return out.error;
  };
  pkg();
  // A package.json alone does not make a native project: the registry must be named.
  assert.equal(error(['add', 'tag-row']).code, 'E_NOT_A_PROJECT');
  assert.match(error(['add', 'tag-row', '--registry', registry]).hint, /npm install "ink@\^8\.0\.0"/);
  // A project on Bun is told Bun's commands.
  writeFileSync(join(project, 'bun.lock'), '{}\n');
  assert.match(error(['add', 'tag-row', '--registry', registry]).hint, /bun add "ink@\^8\.0\.0"/);
  rmSync(join(project, 'bun.lock'));
  pkg('^7.2.0');
  assert.equal(error(['add', 'tag-row', '--registry', registry]).code, 'E_TOOLKIT_VERSION');
  pkg('^8.1.0');
  const first = JSON.parse(run(['add', 'tag-row', '--registry', registry, '--json'], project));
  assert.deepEqual(validate(first, 'add.schema.json'), []);
  assert.deepEqual(first.added, { modules: [], components: ['tag-row'], brought: ['base', 'badge'] });
  assert.deepEqual([first.native, first.reinstall], [{ toolkit: { crate: 'ink', version: '8.1.0' }, crates: [], npm: ['react', 'figures'], texts: 6 }, true]);
  assert.deepEqual(first.files, ['package.json', 'src/components/badge.tsx', 'src/components/tag-row.tsx', 'src/i18n/en.ts', 'src/i18n/fr.ts', 'src/i18n/index.ts', 'src/ui.tsx']);
  assert.equal(read(project, 'package.json'), '{\n  "name": "other",\n  "type": "module",\n  "dependencies": {\n    "figures": "^6.1.0",\n    "ink": "^8.1.0",\n    "react": "^19.3.1"\n  }\n}\n');
  assert.equal(read(project, 'src', 'i18n', 'fr.ts'), "// Every text in French, with the keys of en.ts.\n\nimport type { Messages } from './en.js';\n\nexport const fr: Messages = {\n  'base.footer': 'Fait avec soin',\n  'badge.count': '{count} nouveaux',\n  'tag.remove': \"Retirer le libellé de l'étiquette\",\n  'tag.empty': 'Aucune étiquette',\n};\n");
  // Again: nothing changes, though the project has its own texts among them; by --stack with --source too.
  writeFileSync(join(project, 'src', 'i18n', 'en.ts'), read(project, 'src', 'i18n', 'en.ts').replace("  'badge.count'", "  'mine.title': 'Mine',\n  'badge.count'"));
  const second = JSON.parse(run(['add', 'tag-row', 'badge', '--registry', registry, '--json'], project));
  assert.deepEqual([second.present, second.files, second.native.npm, second.reinstall], [['badge', 'tag-row'], [], undefined, false]);
  assert.match(run(['add', 'badge', '--stack', 'nodekit', '--source', src], project), /badge is already in the project/);
  // A catalogue the project took away comes back with the base item; one it rewrote without an object of texts stops
  // the install, and nothing is written.
  rmSync(join(project, 'src', 'i18n', 'fr.ts'));
  assert.deepEqual(JSON.parse(run(['add', 'badge', '--registry', registry, '--json'], project)).files, ['src/i18n/fr.ts']);
  assert.match(read(project, 'src', 'i18n', 'fr.ts'), /'base\.footer': 'Fait avec soin',\n  'badge\.count': '\{count\} nouveaux',\n\};/);
  writeFileSync(join(project, 'src', 'i18n', 'fr.ts'), 'export const fr = {};\n');
  assert.match(error(['add', 'badge', '--registry', registry]).message, /its texts go into src\/i18n\/fr\.ts, which exports no object of texts/);
  assert.equal(read(project, 'src', 'i18n', 'fr.ts'), 'export const fr = {};\n');

  // An item's file may not name the app: nothing fills its name in a Node project.
  const badgeFile = join(src, 'templates/nodekit/src/components/badge.tsx');
  writeFileSync(badgeFile, `${read(badgeFile)}// Node Kit\n`);
  assert.throws(() => run(['registry', '--source', src]), (e) => /badge\.tsx holds "Node Kit", which a project names \{name\}: an item's file may not name the app/.test(e.stdout));
  // The template must ask for the toolkit as the registry says.
  writeFileSync(badgeFile, read(badgeFile).replace('// Node Kit\n', ''));
  const manifestPath = join(src, 'templates/nodekit/bodyshell.template.json');
  const manifest = JSON.parse(read(manifestPath));
  manifest.components.registry.toolkit.version = '^9.0.0';
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  assert.throws(() => run(['registry', '--source', src]), (e) => /package\.json asks for ink \^8\.0\.0, components\.registry\.toolkit says \^9\.0\.0/.test(e.stdout));
  rmSync(src, { recursive: true, force: true });
});

test('go.mod: requirements read, compared and added, and Go versions', async () => {
  const { accepts } = await import('../dist/native.js');
  const { addModules, componentModules, modulePath, requirements } = await import('../dist/gomod.js');
  // A Go version is accepted as Cargo reads a requirement: from it on, in the same major version.
  assert.ok(accepts('v2.2.0', 'v2.2.0') && accepts('v2.2.0', 'v2.5.1'));
  assert.ok(!accepts('v2.2.0', 'v2.1.9') && !accepts('v2.2.0', 'v3.0.0'));
  assert.ok(accepts('v0.4.0', 'v0.4.3') && !accepts('v0.4.0', 'v0.5.0'));

  const mod = read(fixture, 'templates/gokit/go.mod');
  assert.equal(modulePath(mod), 'gokit');
  assert.equal(modulePath('// The app.\nmodule "example.com/app" // its path\n'), 'example.com/app');
  assert.equal(modulePath('go 1.26.0\n'), null);
  assert.deepEqual(requirements(mod).get('example.com/tui/v2'), { name: 'example.com/tui/v2', version: 'v2.2.0', indirect: false });
  assert.deepEqual(requirements(mod).get('example.com/spring'), { name: 'example.com/spring', version: 'v0.2.0', indirect: true });
  assert.deepEqual(requirements('module app\n\nrequire example.com/one v1.0.0 // indirect\n').get('example.com/one'), { name: 'example.com/one', version: 'v1.0.0', indirect: true });
  // The components that share a module share its block; a requirement of another module is not a component's.
  const bars = [{ name: 'example.com/bars/v2', version: 'v2.1.0' }];
  assert.deepEqual([...componentModules(mod)], [['meter', bars], ['gauge', bars]]);
  // A condition any name of which is not enough to keep the block names no component.
  assert.deepEqual([...componentModules(mod.replace('component:meter || component:gauge', 'gallery && component:meter'))], []);

  // Added at the end of the block of the project's own requirements, once; one already required is left alone.
  const project = 'module example.com/app\n\ngo 1.26.0\n\nrequire (\n\texample.com/tui/v2 v2.3.0\n)\n\nrequire (\n\texample.com/width v0.4.0 // indirect\n)\n';
  const done = addModules(project, [...bars, { name: 'example.com/tui/v2', version: 'v2.2.0' }, { name: 'example.com/width', version: 'v0.5.0' }]);
  assert.deepEqual(done.added, ['example.com/bars/v2']);
  assert.equal(done.text, project.replace('\texample.com/tui/v2 v2.3.0\n', '\texample.com/tui/v2 v2.3.0\n\texample.com/bars/v2 v2.1.0\n'));
  assert.deepEqual(addModules(done.text, bars), { text: done.text, added: [] });
  // No block of its own requirements: the first block; no block at all: one is made, CRLF kept.
  const indirect = addModules('module app\n\nrequire (\n\texample.com/width v0.4.0 // indirect\n)\n', bars);
  assert.equal(indirect.text, 'module app\n\nrequire (\n\texample.com/width v0.4.0 // indirect\n\texample.com/bars/v2 v2.1.0\n)\n');
  assert.equal(addModules('module app\r\n\r\ngo 1.26.0\r\n', bars).text, 'module app\r\n\r\ngo 1.26.0\r\n\r\nrequire (\r\n\texample.com/bars/v2 v2.1.0\r\n)\r\n');
  assert.equal(addModules('go 1.26.0\n', bars), null);
});

test('check compares the Go modules a component declares with its blocks of go.mod', () => {
  const dir = copyFixture();
  const manifestPath = join(dir, 'templates/gokit/bodyshell.template.json');
  const manifest = JSON.parse(read(manifestPath));
  const save = () => writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  const fails = (pattern) => assert.throws(() => run(['check', '--source', dir, '--stack', 'gokit']), (e) => pattern.test(e.stdout));
  // The fixture is no whole template, so check fails on other items: what it says of the modules is in its output.
  assert.throws(() => run(['check', '--source', dir, '--stack', 'gokit']), (e) => /✓ components 2, 3 in the native registry/.test(e.stdout) && !/E5/.test(e.stdout));
  manifest.components.items.meter.packages.go = [{ name: 'example.com/bars/v2', version: 'v2.0.0' }];
  save();
  fails(/E5 component "meter": module "example\.com\/bars\/v2" is declared as example\.com\/bars\/v2 v2\.0\.0, its block of go\.mod says example\.com\/bars\/v2 v2\.1\.0/);
  delete manifest.components.items.meter.packages;
  save();
  fails(/E5 component "meter": module "example\.com\/bars\/v2" of its block of go\.mod is not declared in components\.items\.meter\.packages\.go/);
  manifest.components.items.meter.packages = { go: [{ name: 'example.com/bars/v2', version: 'v2.1.0' }, { name: 'example.com/spring', version: 'v0.2.0' }] };
  save();
  // A requirement marked indirect is another module's, not the component's.
  fails(/E5 component "meter": module "example\.com\/spring" is declared but not in its block of go\.mod \(@bodyshell:if component:meter\)/);
  rmSync(dir, { recursive: true, force: true });
});

test("a native registry of a Go module: the version go.mod requires, the module's path named {slug}; add fills it and requires its modules", () => {
  const validate = validator(join(here, '..', 'schema'));
  assert.deepEqual(validate(JSON.parse(read(fixture, 'templates/gokit/bodyshell.template.json')), 'bodyshell.template.schema.json'), []);
  const src = copyFixture();
  run(['registry', '--source', src]);
  const registry = join(src, 'registry', 'gokit');
  const item = (name) => JSON.parse(read(registry, `${name}.json`));
  for (const name of ['base', 'meter', 'gauge']) assert.deepEqual(validate(item(name), 'registry-item.native.schema.json'), [], name);
  assert.deepEqual(item('base').toolkit, { crate: 'example.com/tui/v2', version: 'v2.2.0', ecosystem: 'go' });
  assert.deepEqual(item('base').packages, { go: [{ name: 'example.com/colour', version: 'v1.3.0' }] });
  // A file imports the module's own packages by its path, left as {slug}; go.mod's lines are packages, not insertions.
  const meter = item('meter');
  assert.deepEqual(meter.files.map((f) => f.target), ['internal/widgets/meter.go', 'internal/widgets/meter_test.go']);
  assert.match(meter.files[0].content, /^\t"\{slug\}\/internal\/theme"$/m);
  assert.deepEqual(meter.packages, { go: [{ name: 'example.com/bars/v2', version: 'v2.1.0' }] });
  assert.equal(meter.register, undefined);
  assert.match(read(registry, 'docs', 'meter.md'), /^- the Go module `example\.com\/bars\/v2` v2\.1\.0$/m);

  // Installed into a module as `go mod init` and `go get` make one: a later version of the same major version.
  const project = join(src, 'other');
  mkdirSync(project);
  const mod = 'module example.com/team/other\n\ngo 1.26.0\n\nrequire example.com/tui/v2 v2.4.1\n';
  writeFileSync(join(project, 'go.mod'), mod);
  const first = JSON.parse(run(['add', 'meter', 'gauge', '--registry', registry, '--json'], project));
  assert.deepEqual(first.native.toolkit, { crate: 'example.com/tui/v2', version: 'v2.4.1' });
  assert.deepEqual(first.native.go, ['example.com/colour', 'example.com/bars/v2']);
  assert.deepEqual(first.files, ['go.mod', 'internal/theme/theme.go', 'internal/widgets/gauge.go', 'internal/widgets/meter.go', 'internal/widgets/meter_test.go']);
  assert.match(read(project, 'internal', 'widgets', 'meter.go'), /^\t"example\.com\/team\/other\/internal\/theme"$/m);
  assert.equal(read(project, 'go.mod'), `${mod}\nrequire (\n\texample.com/colour v1.3.0\n\texample.com/bars/v2 v2.1.0\n)\n`);
  const second = JSON.parse(run(['add', 'meter', 'gauge', '--registry', registry, '--json'], project));
  assert.deepEqual([second.present, second.files], [['meter', 'gauge'], []]);

  // The registry of the one template written for the module the project requires is found by itself.
  const found = JSON.parse(run(['add', 'meter', '--source', src, '--dry-run', '--json'], project));
  assert.deepEqual(found.present, ['meter']);

  // Another major version of the toolkit, an older one, or none, stops the install.
  writeFileSync(join(project, 'go.mod'), mod.replace('v2.4.1', 'v2.1.0'));
  assert.throws(() => run(['add', 'meter', '--registry', registry, '--json'], project), (e) => /E_TOOLKIT_VERSION/.test(e.stdout));
  writeFileSync(join(project, 'go.mod'), 'module example.com/team/other\n\ngo 1.26.0\n');
  assert.throws(() => run(['add', 'meter', '--registry', registry, '--json'], project), (e) => /E_TOOLKIT_MISSING/.test(e.stdout));

  // The template's go.mod must require the toolkit at the version the registry names.
  const template = join(src, 'templates/gokit');
  writeFileSync(join(template, 'go.mod'), read(template, 'go.mod').replace('example.com/tui/v2 v2.2.0', 'example.com/tui/v2 v2.3.0'));
  assert.throws(() => run(['registry', '--source', src]), (e) => /go\.mod requires example\.com\/tui\/v2 v2\.3\.0, components\.registry\.toolkit says v2\.2\.0/.test(e.stdout));
  writeFileSync(join(template, 'go.mod'), read(template, 'go.mod').replace('v2.3.0', 'v2.2.0'));

  // An item's file may name the app only by its module's path: its display name cannot be filled.
  const file = join(template, 'internal/widgets/meter.go');
  writeFileSync(file, `${read(file)}// Go Kit\n`);
  assert.throws(() => run(['registry', '--source', src]), (e) => /meter\.go holds "Go Kit", which a project names \{name\}: an item's file may name the app only by its module's path \(\{slug\}\)/.test(e.stdout));
  rmSync(src, { recursive: true, force: true });
});

test('a native registry of an npm toolkit whose components are a scanned folder: each item carries the packages it declares', () => {
  const src = copyFixture();
  const manifestPath = join(src, 'templates/nodekit/bodyshell.template.json');
  const manifest = JSON.parse(read(manifestPath));
  // The folder's files are the components (solid's shape): the manifest adds only their packages.
  manifest.components.dir = 'src/components';
  manifest.components.pattern = '*.tsx';
  for (const item of Object.values(manifest.components.items)) {
    delete item.files;
    delete item.title;
    delete item.description;
  }
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  assert.match(run(['registry', '--source', src]), /nodekit: 3 components and their pages written/);
  const item = (name) => JSON.parse(read(src, 'registry', 'nodekit', `${name}.json`));
  assert.deepEqual(item('badge').packages, { npm: [{ name: 'figures', version: '^6.1.0' }] });
  assert.equal(item('tag-row').packages, undefined);
  assert.deepEqual(item('tag-row').registryDependencies, ['base', 'badge']);
  rmSync(src, { recursive: true, force: true });
});

test('CMake: the version of a toolkit that CMakeLists.txt fetches or finds', async () => {
  const { cmakeVersions, uncommented, versionIn } = await import('../dist/cmake.js');
  assert.equal(uncommented('set(A 1) # a comment\n#[[ a\nblock ]]set(B "#2")\n#[==[ ]] ]==]x'), 'set(A 1) \nset(B "#2")\nx');
  assert.deepEqual(['v7.0.3', 'https://host/archive/refs/tags/v7.0.3.tar.gz', 'https://host/download/v6.1.9/ftxui-6.1.9.zip', '5f1c2a3', 'main'].map(versionIn), ['7.0.3', '7.0.3', '6.1.9', null, null]);
  // An archive's address, its variable set before it; any case; another package's declaration aside.
  const byUrl = 'set(FTXUI_VERSION 7.0.3) # pinned\nFetchContent_Declare(other URL "https://x/v1.2.3.tar.gz")\nfetchcontent_declare(FTXUI\n  URL "https://github.com/ArthurSonzogni/FTXUI/archive/refs/tags/v${FTXUI_VERSION}.tar.gz"\n  URL_HASH SHA256=00)\n';
  assert.deepEqual(cmakeVersions(byUrl, 'ftxui'), ['7.0.3']);
  assert.deepEqual(cmakeVersions(byUrl, 'other'), ['1.2.3']);
  // A tag; a commit, which names no version, is given as it is; a find_package's least version.
  assert.deepEqual(cmakeVersions('FetchContent_Declare(ftxui GIT_REPOSITORY https://x/FTXUI GIT_TAG v6.1.9)', 'ftxui'), ['6.1.9']);
  assert.deepEqual(cmakeVersions('FetchContent_Declare(ftxui GIT_REPOSITORY https://x GIT_TAG 5f1c2a3)', 'ftxui'), ['5f1c2a3']);
  assert.deepEqual(cmakeVersions('find_package(ftxui 7.0 REQUIRED)\nfind_package(Threads REQUIRED)', 'ftxui'), ['7.0']);
  // None: a commented declaration, a find_package without a version, another name.
  assert.deepEqual(cmakeVersions('# FetchContent_Declare(ftxui GIT_TAG v7.0.3)\nfind_package(ftxui CONFIG REQUIRED)', 'ftxui'), []);
});

test('a C++ catalogue: its texts read by key, and those it lacks added before the line that closes its list', async () => {
  const { cppCatalogue, cppTexts, mergeCppTexts, quoteCpp, textsFormat } = await import('../dist/native.js');
  const en = '// The texts.\n#pragma once\n\nnamespace app {\n\ninline constexpr auto en = std::to_array<Text>({\n    // The app\n    {"app.title", "Mine"},\n    {"app.path", "C:\\\\temp \\"x\\""},  // a note\n});\n\n}  // namespace app\n';
  assert.deepEqual([...cppTexts(en)], [['app.title', 'Mine'], ['app.path', 'C:\\temp "x"']]);
  assert.deepEqual(cppCatalogue(en.split('\n')), { open: 5, close: 9 });
  assert.deepEqual([quoteCpp('plain'), quoteCpp('say "it\'s"'), quoteCpp('a\\b\nc')], ['"plain"', '"say \\"it\'s\\""', '"a\\\\b\\nc"']);
  assert.deepEqual(['src/i18n/fr.hpp', 'fr.h', 'src/fr.ts', 'fr.toml'].map(textsFormat), ['cpp', 'cpp', 'ts', 'toml']);
  const merged = mergeCppTexts(en, { 'app.title': 'Theirs', 'tag.remove': 'Retirer l\'« étiquette »', 'tag.empty': 'No tag' });
  assert.equal(merged.added, 2);
  assert.equal(merged.text, en.replace('});', '    {"tag.remove", "Retirer l\'« étiquette »"},\n    {"tag.empty", "No tag"},\n});'));
  assert.deepEqual(mergeCppTexts(merged.text, { 'tag.empty': 'None' }), { text: merged.text, added: 0 });
  // A list with no text yet; line endings kept; no list to add to.
  assert.equal(mergeCppTexts('inline constexpr auto fr = std::to_array<Text>({\r\n});\r\n', { a: 'b' }).text, 'inline constexpr auto fr = std::to_array<Text>({\r\n    {"a", "b"},\r\n});\r\n');
  assert.equal(mergeCppTexts('namespace app {\n}\n', { a: 'b' }), null);
});

test('a native registry of a CMake toolkit: C++ texts, the sources a line of cmake/Components.cmake; add installs it into a CMake project', () => {
  const validate = validator(join(here, '..', 'schema'));
  assert.deepEqual(validate(JSON.parse(read(fixture, 'templates/cppkit/bodyshell.template.json')), 'bodyshell.template.schema.json'), []);
  const src = copyFixture();
  assert.match(run(['registry', '--source', src]), /cppkit: 3 components and their pages written/);
  const registry = join(src, 'registry', 'cppkit');
  const item = (name) => JSON.parse(read(registry, `${name}.json`));
  for (const name of ['base', 'badge', 'tag-row']) assert.deepEqual(validate(item(name), 'registry-item.native.schema.json'), [], name);
  // The base: the file of the sources with no component's line, its catalogues as files holding the one text its code
  // shows.
  const base = item('base');
  assert.deepEqual(base.toolkit, { crate: 'ftxui', version: '7.0.3', ecosystem: 'cmake' });
  assert.deepEqual(base.files.map((f) => f.target), ['cmake/Components.cmake', 'src/ui.hpp', 'src/ui.cpp', 'src/i18n/text.hpp', 'src/i18n/en.hpp', 'src/i18n/fr.hpp']);
  assert.match(base.files[0].content, /set\(component_sources\n {2}src\/ui\.cpp\n {2}# The components, one line each\.\n\)\n/);
  assert.match(base.files[5].content, /to_array<Text>\(\{\n {4}\{"base\.footer", "Fait avec soin"\},\n\}\);/);
  assert.equal(base.messages, undefined);
  // A component: its texts by key in both catalogues, its sources after the line every project of the base has; one
  // that needs another, after that one's.
  const badge = item('badge');
  assert.deepEqual(badge.messages, [
    { language: 'en', target: 'src/i18n/en.hpp', texts: { 'badge.count': '{count} new' } },
    { language: 'fr', target: 'src/i18n/fr.hpp', texts: { 'badge.count': '{count} nouveaux' } },
  ]);
  assert.deepEqual(badge.register, [{ file: 'cmake/Components.cmake', anchor: '# The components, one line each.', line: '  src/components/badge.cpp' }]);
  const row = item('tag-row');
  assert.deepEqual([row.registryDependencies, row.register], [['base', 'badge'], [{ file: 'cmake/Components.cmake', anchor: 'src/components/badge.cpp', line: '  src/components/tag_row.cpp' }]]);
  assert.deepEqual(row.messages[0].texts, { 'tag.remove': 'Remove the "tag"', 'tag.empty': 'No tag' });
  assert.match(read(registry, 'docs', 'tag-row.md'), /- `src\/components\/tag_row\.cpp` in `cmake\/Components\.cmake`/);

  // Installed into a CMake project: the toolkit by the version its FetchContent_Declare names.
  const project = join(src, 'other');
  mkdirSync(project);
  const lists = (fetch) => writeFileSync(join(project, 'CMakeLists.txt'), `cmake_minimum_required(VERSION 3.25)\nproject(other LANGUAGES CXX)\ninclude(FetchContent)\n${fetch}add_executable(other main.cpp)\n`);
  const error = (args) => {
    let out;
    assert.throws(() => run([...args, '--json'], project), (e) => ((out = JSON.parse(e.stdout)), true));
    return out.error;
  };
  lists('');
  const missing = error(['add', 'tag-row', '--registry', registry]);
  assert.deepEqual([missing.code, missing.message], ['E_TOOLKIT_MISSING', 'The project does not use ftxui, which the items are written for']);
  assert.match(missing.hint, /FetchContent_Declare\(ftxui GIT_REPOSITORY … GIT_TAG v7\.0\.3\)/);
  lists('FetchContent_Declare(ftxui GIT_REPOSITORY https://github.com/ArthurSonzogni/FTXUI GIT_TAG v6.1.9)\n');
  const old = error(['add', 'tag-row', '--registry', registry]);
  assert.deepEqual([old.code, old.message], ['E_TOOLKIT_VERSION', 'The project asks for ftxui 6.1.9; the items are written for 7.0.3']);
  lists('FetchContent_Declare(ftxui GIT_REPOSITORY https://github.com/ArthurSonzogni/FTXUI GIT_TAG v7.1.0)\nFetchContent_MakeAvailable(ftxui)\n');
  // By name, with --stack and --source: the one template whose toolkit the project fetches.
  const first = JSON.parse(run(['add', 'tag-row', '--stack', 'cppkit', '--source', src, '--json'], project));
  assert.deepEqual(validate(first, 'add.schema.json'), []);
  assert.deepEqual(first.added, { modules: [], components: ['tag-row'], brought: ['base', 'badge'] });
  assert.deepEqual(first.native, { toolkit: { crate: 'ftxui', version: '7.1.0' }, crates: [], texts: 6 });
  assert.deepEqual(first.files, ['cmake/Components.cmake', 'src/components/badge.cpp', 'src/components/badge.hpp', 'src/components/tag_row.cpp', 'src/components/tag_row.hpp', 'src/i18n/en.hpp', 'src/i18n/fr.hpp', 'src/i18n/text.hpp', 'src/ui.cpp', 'src/ui.hpp']);
  assert.match(read(project, 'cmake', 'Components.cmake'), /# The components, one line each\.\n {2}src\/components\/badge\.cpp\n {2}src\/components\/tag_row\.cpp\n\)\n/);
  assert.match(read(project, 'src', 'i18n', 'fr.hpp'), /\{"base\.footer", "Fait avec soin"\},\n {4}\{"badge\.count", "\{count\} nouveaux"\},\n {4}\{"tag\.remove", "Retirer l'« étiquette »"\},\n {4}\{"tag\.empty", "Aucune étiquette"\},\n\}\);/);
  assert.match(read(project, 'src', 'i18n', 'en.hpp'), /\{"tag\.remove", "Remove the \\"tag\\""\},/);
  // Again: nothing changes, though the project has its own texts and sources among them.
  writeFileSync(join(project, 'src', 'i18n', 'en.hpp'), read(project, 'src', 'i18n', 'en.hpp').replace('    {"badge.count"', '    {"mine.title", "Mine"},\n    {"badge.count"'));
  writeFileSync(join(project, 'cmake', 'Components.cmake'), read(project, 'cmake', 'Components.cmake').replace('  src/components/badge.cpp', '  src/mine.cpp\n  src/components/badge.cpp'));
  const second = JSON.parse(run(['add', 'tag-row', 'badge', '--registry', registry, '--json'], project));
  assert.deepEqual([second.present, second.files], [['badge', 'tag-row'], []]);
  // A catalogue rewritten without a list of texts stops the install, and nothing is written.
  writeFileSync(join(project, 'src', 'i18n', 'fr.hpp'), 'namespace kit {}\n');
  rmSync(join(project, 'src', 'components', 'tag_row.cpp'));
  assert.match(error(['add', 'tag-row', '--registry', registry]).message, /its texts go into src\/i18n\/fr\.hpp, which declares no list of texts/);
  assert.equal(existsSync(join(project, 'src', 'components', 'tag_row.cpp')), false);

  // An item's file may not name the app: nothing fills its name in a C++ project.
  const badgeFile = join(src, 'templates/cppkit/src/components/badge.cpp');
  writeFileSync(badgeFile, `${read(badgeFile)}// Cpp Kit\n`);
  assert.throws(() => run(['registry', '--source', src]), (e) => /badge\.cpp holds "Cpp Kit", which a project names \{name\}: an item's file may not name the app/.test(e.stdout));
  // The template must fetch the toolkit as the registry says.
  writeFileSync(badgeFile, read(badgeFile).replace('// Cpp Kit\n', ''));
  const manifestPath = join(src, 'templates/cppkit/bodyshell.template.json');
  const manifest = JSON.parse(read(manifestPath));
  manifest.components.registry.toolkit.version = '7.1.0';
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  assert.throws(() => run(['registry', '--source', src]), (e) => /CMakeLists\.txt fetches ftxui 7\.0\.3, components\.registry\.toolkit says 7\.1\.0/.test(e.stdout));
  rmSync(src, { recursive: true, force: true });
});
