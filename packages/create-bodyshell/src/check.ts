// For template authors and CI: every template against the checklist of docs/template-checklist.md, as far as its
// files can tell, and every profile of every template generated. Each finding names its item of the checklist (E2,
// L1…): "✗" fails the check, "!" is a note that does not. With an output folder, the generated projects are kept
// so that CI can build each one.

import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, sep } from 'node:path';
import { namesIn } from './expr.js';
import { baseGaps, isWindowed, loadBaseComponents } from './base.js';
import { componentCrates, dependencyLine, sameDependency } from './cargo.js';
import { componentModules, GO_MOD, moduleLine, sameModule } from './gomod.js';
import { importedPackages, npmDependencies } from './npm.js';
import { componentNugetPackages, nugetKey, nugetLine, PACKAGES_PROPS, sameNuget } from './nuget.js';
import { componentRequirements, normalizeName, requirementLine, sameRequirement } from './pyproject.js';
import { loadCatalog } from './components.js';
import { readExamples } from './examples.js';
import { copyTemplate, generate, hasJsonItem, hasJsonKey, isText } from './generate.js';
import { matches } from './glob.js';
import { resolveModules, type PackageDef } from './manifest.js';
import { markerConditions } from './markers.js';
import { deriveNames } from './names.js';
import { buildRegistry, itemCount } from './registry.js';
import { localStacks } from './source.js';

/** The notes for coding agents, as a template keeps them; generation renames them AGENTS.md. */
const NOTES = 'AGENTS.project.md';

/** The sections every template's README has (H1), under one of these names; AGENTS.md links to some of them. */
const README_SECTIONS: string[][] = [
  ['Getting started'],
  ['Created from a template'],
  ['What is inside', 'What the template holds', 'What the app holds'],
  ['Theme'],
  ['Translations', 'Languages'],
  ['Adding a page'],
  ['Renaming the app', 'Renaming the application'],
  ['Third-party licences'],
];

function walk(root: string, dir = root, out: string[] = []): string[] {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, e.name);
    if (e.isDirectory()) walk(root, full, out);
    else out.push(relative(root, full).split(sep).join('/'));
  }
  return out;
}

/** What follows a Markdown heading, up to the next heading of any level; null when there is no such heading. */
function section(text: string, heading: string): string | null {
  const lines = text.split(/\r?\n/);
  const at = lines.findIndex((l) => new RegExp(`^#{1,6} +${heading}\\s*$`).test(l));
  if (at < 0) return null;
  const end = lines.findIndex((l, i) => i > at && /^#{1,6} /.test(l));
  return lines.slice(at + 1, end < 0 ? undefined : end).join('\n');
}

/** Whether a stack's name stands alone in a text: "gpui" is not in "gpui-ce". */
const names = (text: string, stack: string) => new RegExp(`(^|[^\\w-])${stack}([^\\w-]|$)`, 'm').test(text);

export function checkTemplates(repoRoot: string, log: (msg: string) => void, onlyStack?: string, outDir?: string): boolean {
  let ok = true;
  const error = (item: string, msg: string) => {
    ok = false;
    log(`  ✗ ${item} ${msg}`);
  };
  const note = (item: string, msg: string) => log(`  ! ${item} ${msg}`);
  const manifests = localStacks(repoRoot).filter((m) => !onlyStack || m.stack === onlyStack);
  if (!manifests.length) {
    log(`No template found under ${repoRoot}`);
    return false;
  }
  const readRepo = (...path: string[]) => (existsSync(join(repoRoot, ...path)) ? readFileSync(join(repoRoot, ...path), 'utf8') : null);
  const workflow = readRepo('.github', 'workflows', 'templates.yml');
  const rootReadme = readRepo('README.md');
  const cliReadme = readRepo('packages', 'create-bodyshell', 'README.md');

  for (const m of manifests) {
    log(`${m.stack}`);
    const templateDir = join(repoRoot, 'templates', m.stack);
    // The files a project would start from.
    const staging = mkdtempSync(join(tmpdir(), `bodyshell-check-${m.stack}-`));
    copyTemplate(templateDir, staging, m);
    const files = walk(staging);
    const moduleNames = new Set(Object.keys(m.modules));

    // E. The manifest.
    if (!m.title?.trim() || !m.description?.trim()) error('E1', 'the manifest needs a title and a description');
    if (!m.requirements?.length) error('E1', 'the manifest lists no requirements: what the machine needs to build a project');
    if (!m.modules['core']?.required) error('E2', 'no "core" module with "required": true');
    for (const [name, mod] of Object.entries(m.modules)) {
      if (name !== 'core' && mod.required) error('E2', `module "${name}" is required: only "core" is`);
      if (!mod.title || !mod.description) error('E2', `module "${name}" needs a title and a description`);
    }
    if (!m.profiles['minimal']) error('E3', 'no "minimal" profile');
    if (!m.profiles['full']?.modules.includes('*')) error('E3', 'no "full" profile that keeps every module ("modules": ["*"])');
    for (const [name, p] of Object.entries(m.profiles)) {
      for (const n of p.modules.filter((n) => m.modules[n]?.onRequest)) error('E3', `profile "${name}" lists "${n}", a module kept only on request (--with)`);
    }
    for (const [name, mod] of Object.entries(m.modules)) {
      for (const rule of mod.files ?? []) {
        const path = typeof rule === 'string' ? rule : rule.path;
        if (!files.some((f) => matches(path, f))) error('E4', `module "${name}": "${path}" matches no file`);
      }
    }
    if (files.includes('package.json')) {
      const pkg = JSON.parse(readFileSync(join(staging, 'package.json'), 'utf8')) as Record<string, Record<string, string> | undefined>;
      const packages = new Set(['dependencies', 'devDependencies', 'optionalDependencies'].flatMap((k) => Object.keys(pkg[k] ?? {})));
      const scripts = new Set(Object.keys(pkg['scripts'] ?? {}));
      for (const [name, mod] of Object.entries(m.modules)) {
        for (const p of mod.npm ?? []) if (!packages.has(p)) error('E5', `module "${name}": npm package "${p}" is not in package.json`);
        for (const sc of mod.scripts ?? []) if (!scripts.has(sc)) error('E5', `module "${name}": script "${sc}" is not in package.json`);
        for (const field of mod.packageFields ?? []) if (!(field in pkg)) error('E5', `module "${name}": field "${field}" is not in package.json`);
      }
    }
    // The crates (pip, NuGet packages, Go modules) a component declares are those its block of Cargo.toml
    // (pyproject.toml; the project files and Directory.Packages.props; go.mod) adds, no more, no fewer.
    const named = (file: string) => files.filter((f) => f === file || f.endsWith(`/${file}`));
    const read = (list: string[]) => list.map((f) => readFileSync(join(staging, f), 'utf8'));
    const blocksOf = (list: string[], parse: (text: string) => Map<string, PackageDef[]>) => {
      const blocks = new Map<string, PackageDef[]>();
      for (const text of read(list)) for (const [c, deps] of parse(text)) blocks.set(c, [...(blocks.get(c) ?? []), ...deps]);
      return blocks;
    };
    const ecosystems = [
      { key: 'cargo', what: 'crate', file: 'Cargo.toml', blocks: () => blocksOf(named('Cargo.toml'), componentCrates), line: dependencyLine, same: sameDependency, id: (d: PackageDef) => d.name },
      { key: 'pip', what: 'package', file: 'pyproject.toml', blocks: () => blocksOf(named('pyproject.toml'), componentRequirements), line: requirementLine, same: sameRequirement, id: (d: PackageDef) => normalizeName(d.name) },
      {
        key: 'nuget',
        what: 'package',
        file: `the .csproj and ${PACKAGES_PROPS}`,
        blocks: () => componentNugetPackages(read(files.filter((f) => f.endsWith('.csproj'))), read(named(PACKAGES_PROPS))),
        line: nugetLine,
        same: sameNuget,
        id: (d: PackageDef) => nugetKey(d.name),
      },
      // The module's own go.mod, at its root: one of a folder below is another module's.
      { key: 'go', what: 'module', file: GO_MOD, blocks: () => blocksOf(files.filter((f) => f === GO_MOD), componentModules), line: moduleLine, same: sameModule, id: (d: PackageDef) => d.name },
    ] as const;
    const items = m.components?.items ?? {};
    for (const eco of ecosystems) {
      const blocks = eco.blocks();
      for (const name of new Set([...Object.keys(items), ...blocks.keys()])) {
        const declared = items[name]?.packages?.[eco.key] ?? [];
        const marked = blocks.get(name) ?? [];
        for (const d of declared) {
          const found = marked.find((b) => eco.id(b) === eco.id(d));
          if (!found) error('E5', `component "${name}": ${eco.what} "${d.name}" is declared but not in its block of ${eco.file} (@bodyshell:if component:${name})`);
          else if (!eco.same(found, d)) error('E5', `component "${name}": ${eco.what} "${d.name}" is declared as ${eco.line(d)}, its block of ${eco.file} says ${eco.line(found)}`);
        }
        for (const b of marked) {
          if (!declared.some((d) => eco.id(d) === eco.id(b))) error('E5', `component "${name}": ${eco.what} "${b.name}" of its block of ${eco.file} is not declared in components.items.${name}.packages.${eco.key}`);
        }
      }
    }
    // package.json holds no marker. In a native registry on an npm toolkit, the npm packages the base item and each
    // component declare are those their own files import, the toolkit's aside (and the base's, for a component), at
    // the ranges package.json's dependencies give them.
    const native = m.components?.registry;
    if (native?.format === 'native' && native.toolkit?.ecosystem === 'npm' && native.base && files.includes('package.json')) {
      const ranges = npmDependencies(readFileSync(join(staging, 'package.json'), 'utf8'));
      const compare = (who: string, where: string, own: string[], declared: PackageDef[], given: string[]) => {
        const imported = importedPackages(templateDir, own, m.components?.aliases).filter((p) => !given.includes(p));
        for (const d of declared) {
          const range = ranges.get(d.name);
          if (range === undefined) error('E5', `${who}: npm package "${d.name}" is declared but not in the dependencies of package.json`);
          else if (range !== d.version) error('E5', `${who}: npm package "${d.name}" is declared as ${d.version}, the dependencies of package.json say ${range}`);
          if (!imported.includes(d.name)) error('E5', `${who}: npm package "${d.name}" is declared but none of its files imports it`);
        }
        for (const p of imported) {
          if (!declared.some((d) => d.name === p)) error('E5', `${who}: its files import the npm package "${p}", which is not declared in ${where}.packages.npm`);
        }
      };
      const toolkit = native.toolkit.crate;
      const baseDeclared = native.base.packages?.npm ?? [];
      compare('the base item', 'components.registry.base', native.base.files, baseDeclared, [toolkit]);
      try {
        const catalog = loadCatalog(m, templateDir);
        for (const c of catalog.components.values()) {
          const theirs = new Set(catalog.closure(c.requires).files);
          const own = c.files.filter((f) => !theirs.has(f) && !native.base!.files.includes(f));
          compare(`component "${c.name}"`, `components.items.${c.name}`, own, items[c.name]?.packages?.npm ?? [], [toolkit, ...baseDeclared.map((d) => d.name)]);
        }
      } catch {
        // Components that cannot be read: E6 below says why.
      }
    }
    for (const [name, mod] of Object.entries(m.modules)) {
      for (const [glob, keys] of Object.entries(mod.jsonKeys ?? {})) {
        const owned = files.filter((f) => matches(glob, f));
        if (!owned.length) error('E4', `module "${name}": "${glob}" matches no file`);
        for (const f of owned) {
          const data = JSON.parse(readFileSync(join(staging, f), 'utf8')) as unknown;
          for (const k of keys) if (!hasJsonKey(data, k)) error('E4', `module "${name}": key "${k}" is not in ${f}`);
        }
      }
      for (const [glob, values] of Object.entries(mod.jsonItems ?? {})) {
        const owned = files.filter((f) => matches(glob, f));
        if (!owned.length) error('E4', `module "${name}": "${glob}" matches no file`);
        for (const f of owned) {
          const data = JSON.parse(readFileSync(join(staging, f), 'utf8')) as unknown;
          for (const v of values) if (!hasJsonItem(data, v)) error('E4', `module "${name}": no array of ${f} holds "${v}"`);
        }
      }
    }
    if (!m.install?.command) error('E6', 'no install.command: what installs the dependencies');
    if (!m.next?.length) error('E6', 'no "next": the commands that start the app');

    // B4. A gallery of the controls, which an app leaves out before shipping.
    if (!m.modules['gallery']) error('B4', 'no "gallery" module that shows the controls');
    else if (m.modules['gallery'].required) error('B4', 'the "gallery" module is required: --without gallery must leave it out');

    // F1. Markers name modules of the manifest, or its components (`component:<name>`).
    // Read once, at the first marker that names a component; null when the components cannot be read (E6 says why).
    let componentNames: Set<string> | null | undefined;
    for (const f of files) {
      const full = join(staging, f);
      if (!isText(full)) continue;
      for (const cond of markerConditions(readFileSync(full, 'utf8'))) {
        for (const n of namesIn(cond)) {
          if (!n.startsWith('component:')) {
            if (!moduleNames.has(n.replace(/^project:/, ''))) error('F1', `${f}: unknown module "${n}" in marker "${cond}"`);
            continue;
          }
          if (componentNames === undefined) {
            try {
              componentNames = new Set(m.components ? loadCatalog(m, templateDir).components.keys() : []);
            } catch {
              componentNames = null;
            }
          }
          const name = n.slice('component:'.length);
          if (componentNames && !componentNames.has(name)) error('F1', `${f}: unknown component "${name}" in marker "${cond}"`);
        }
      }
    }

    // G. Identity.
    const replaced = m.identity.tokens.map((t) => t.replace);
    if (!replaced.some((r) => r.includes('{name}'))) error('G1', 'no identity token gives the app its display name ({name})');
    if (!replaced.some((r) => /\{(slug|pascal|snake|constant)\}/.test(r))) error('G1', 'no identity token gives the app its name in code ({slug}, {pascal}, {snake} or {constant})');
    for (const glob of m.identity.include ?? []) {
      for (const f of files.filter((f) => matches(glob, f) && /(^|\/)(LICENSE|THIRD_PARTY_NOTICES)[^/]*$/i.test(f))) {
        error('G5', `identity.include rewrites ${f}: licences and notices keep the names they hold`);
      }
    }

    // H. Documentation and licence.
    const readme = existsSync(join(templateDir, 'README.md')) ? readFileSync(join(templateDir, 'README.md'), 'utf8') : null;
    if (readme === null) error('H1', 'no README.md');
    else {
      const headings = new Set([...readme.matchAll(/^#{2,3} +(.+?)\s*$/gm)].map((h) => h[1]!));
      for (const alternatives of README_SECTIONS) {
        if (!alternatives.some((n) => headings.has(n))) error('H1', `README.md has no "${alternatives[0]}" section`);
      }
    }
    if (!existsSync(join(templateDir, 'LICENSE'))) error('H3', "no LICENSE for the template's own code");
    if (!existsSync(join(templateDir, 'THIRD_PARTY_NOTICES.md'))) error('H3', 'no THIRD_PARTY_NOTICES.md for the projects its code comes from');

    // J1, K1, K2. The repository around the template, where it has these files.
    if (workflow !== null && !names(workflow, m.stack)) note('J1', 'no job of .github/workflows/templates.yml names it: CI builds none of its profiles');
    const templatesTable = rootReadme === null ? null : section(rootReadme, 'Templates');
    if (templatesTable !== null && !templatesTable.includes(`| \`${m.stack}\` |`)) error('K1', 'no row in the Templates table of the root README.md');
    const stacksTable = cliReadme === null ? null : section(cliReadme, 'Stacks and profiles');
    if (stacksTable !== null && !stacksTable.includes(`| \`${m.stack}\` |`)) error('K2', 'no row in the Stacks and profiles table of packages/create-bodyshell/README.md');

    // L. What coding agents need: facets, checks, colours' contract, notes, components described and shown.
    const f = m.facets;
    const stable = f?.maturity === 'stable';
    const wanted = (item: string, msg: string) => (stable ? error(item, `${msg}; a stable template has it, or says "experimental"`) : note(item, msg));
    if (!f) error('L1', 'no facets: describe the stack in the manifest\'s "facets" (platforms, languages, rendering, desktopShell, maturity, pros, cons)');
    else {
      if (f.desktopShell && !m.modules['desktop']) error('L1', `facets: desktopShell "${f.desktopShell}" needs the "desktop" module that brings it`);
      if (f.platforms.includes('web') && !f.rendering.includes('browser')) error('L1', 'facets: a template that runs on the web is drawn by the browser ("browser" in rendering)');
    }
    if (!m.verify?.length) wanted('L2', 'no "verify": the commands that check a generated project once installed');
    if (!m.tokens) wanted('L3', 'no "tokens": the contract of its colours (tokens.json, docs/tokens.md, their contrast checked by verify)');
    else for (const file of ['tokens.json', 'docs/tokens.md']) if (!existsSync(join(templateDir, file))) error('L3', `${file} is missing: run "create-bodyshell tokens"`);
    if (!existsSync(join(templateDir, NOTES))) wanted('L4', `no ${NOTES}: its projects get no notes for coding agents (AGENTS.md)`);
    if (m.components?.dir && !m.components.examples?.length) note('L5', 'its components come one by one, but "components.examples" names no file that shows them');
    if (m.components) {
      try {
        const catalog = loadCatalog(m, templateDir);
        // People and agents choose a component by its description: every one needs a whole one.
        for (const c of catalog.components.values()) {
          if (!c.description) error('L6', `"${c.name}" has no description; open ${c.file} with a comment that says what it is (in a .vue or .svelte file, at the top of its <script>)`);
          else if (c.description.endsWith('…')) error('L6', `the description of "${c.name}" is cut; end the first sentence of the comment that opens ${c.file} within 200 characters`);
        }
        // Once a manifest says where its components are shown, each one needs an example there.
        if (m.components.examples?.length) {
          const examples = readExamples(m, templateDir);
          for (const name of examples.keys()) if (!catalog.components.has(name)) error('L5', `an example names "${name}", which is not a component`);
          for (const c of catalog.components.values()) {
            if (!examples.has(c.name)) error('L5', `"${c.name}" has no example; mark where the gallery shows it with @bodyshell-example ${c.name} … @bodyshell-example-end`);
          }
        }
        for (const g of m.components.messages ?? []) if (!files.some((f) => matches(g, f))) error('E4', `components: messages "${g}" matches no file`);
        const published = m.components.registry ? itemCount(buildRegistry(m, templateDir, { api: false })) : 0;
        log(`  ✓ components ${catalog.size}${published ? `, ${published} in the ${m.components.registry!.format} registry` : ''}`);
      } catch (e) {
        error('E6', `components: ${(e as Error).message}`);
      }
    }
    // L8. A windowed template offers the base components of docs/gui-components.md: declared, by their name or an
    // alias, and shown in the gallery. base-components.json lists them and says whether a missing one fails.
    if (isWindowed(m)) {
      const base = loadBaseComponents();
      const report = base.missing === 'error' ? error : note;
      const of = `of the ${base.components.length} base components (docs/gui-components.md)`;
      try {
        const gaps = baseGaps(m, templateDir, base.components.map((c) => c.name));
        if (gaps.undeclared.length) report('L8', `${gaps.undeclared.length} ${of} are missing or not declared, by their name or an alias in components.items: ${gaps.undeclared.join(', ')}`);
        if (gaps.unshown === null) report('L8', `no example ${of}: "components.examples" names no gallery file`);
        else if (gaps.unshown.length) report('L8', `${gaps.unshown.length} ${of} have no example in the gallery (@bodyshell-example <name>): ${gaps.unshown.join(', ')}`);
      } catch {
        // Components or examples that cannot be read: E6 above says why.
      }
    }
    rmSync(staging, { recursive: true, force: true });

    // every profile, then the full one with the modules kept on request, so that their code is generated too
    const onRequest = Object.keys(m.modules).filter((n) => m.modules[n]!.onRequest);
    const runs = Object.keys(m.profiles).map((profile) => ({ profile, label: profile, add: [] as string[] }));
    if (onRequest.length && m.profiles['full']) runs.push({ profile: 'full', label: `full+${onRequest.join('+')}`, add: onRequest });
    for (const { profile: generated, label: profile, add } of runs) {
      const selection = resolveModules(m, generated, add);
      const target = outDir ? join(outDir, `${m.stack}-${profile}`) : mkdtempSync(join(tmpdir(), `bodyshell-${m.stack}-${profile}-`));
      if (outDir) {
        rmSync(target, { recursive: true, force: true });
        mkdirSync(outDir, { recursive: true });
      }
      try {
        const result = generate({
          manifest: m,
          templateDir,
          targetDir: target,
          modules: selection.modules,
          profile: generated,
          names: deriveNames(`check-${generated}`),
          origin: { version: null, ref: 'check', commit: null, repo: null },
          cliVersion: 'check',
        });
        const leftovers = walk(target).filter(
          (f) => isText(join(target, f)) && /@bodyshell:(if|else|end)\b|@bodyshell-example/.test(readFileSync(join(target, f), 'utf8')),
        );
        for (const f of leftovers) error('F2', `${profile}: ${f} still holds a marker`);
        // The notes for coding agents: in every project, named after the app, short.
        if (existsSync(join(templateDir, NOTES))) {
          const notes = join(target, 'AGENTS.md');
          if (!existsSync(notes)) error('L4', `${profile}: no AGENTS.md; rename ${NOTES} to it in identity.renames`);
          else {
            const text = readFileSync(notes, 'utf8');
            let rest = text;
            for (const t of m.identity.tokens) if (t.find === t.replace) rest = rest.split(t.find).join('');
            for (const t of m.identity.tokens) {
              if (t.find !== t.replace && rest.includes(t.find)) error('L4', `${profile}: AGENTS.md still says "${t.find.trim()}"; list ${NOTES} in identity.include`);
            }
            const lines = text.trimEnd().split('\n').length;
            if (lines > 150) error('L4', `${profile}: AGENTS.md has ${lines} lines, 150 at most`);
          }
          if (!existsSync(join(target, 'CLAUDE.md'))) error('L4', `${profile}: no CLAUDE.md beside AGENTS.md`);
        }
        log(`  ✓ ${profile.padEnd(9)} ${result.files} files, ${result.removed} left out (${selection.modules.join(', ')})`);
      } catch (e) {
        error('E4', `${profile}: ${(e as Error).message}`);
      } finally {
        if (!outDir) rmSync(target, { recursive: true, force: true });
      }
    }
  }
  return ok;
}
