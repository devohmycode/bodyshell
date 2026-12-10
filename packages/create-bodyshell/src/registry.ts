// For template authors and CI: publishes the components of the web templates as registries that
// shadcn (React), shadcn-vue (Vue) and shadcn-svelte (Svelte) install one by one:
//
//   npx shadcn@latest add <base-url>/registry/react/code-block.json
//   npx shadcn-vue@latest add <base-url>/registry/vue/code-block.json
//   npx shadcn-svelte@latest add <base-url>/registry/svelte/button.json
//
// Each item carries every file it needs (the components it uses included), so that it installs from a
// URL, a namespace or a local file alike, without depending on other items. Files land under the
// project's components/ui folder and import each other with relative paths.

import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { apiPage, propsSummary, readApi, type ComponentApi } from './api.js';
import { componentDescription, loadCatalog, ownersOf, resolveImport, type Catalog, type Component } from './components.js';
import { TemplateError } from './errors.js';
import { readExamples, type Example } from './examples.js';
import type { Manifest, RegistryDef } from './manifest.js';
import { applyMarkers } from './markers.js';
import { buildNativeRegistry } from './native.js';
import { localStacks } from './source.js';

/** Where items land in a project, under its ui folder, so that they never overwrite its own button or dialog. */
const DEFAULT_FOLDER = 'bodyshell';
const HOMEPAGE = 'https://github.com/devohmycode/bodyshell';
/** The repository's files as served raw, for a registry whose CLI takes an item's URL. */
const RAW = 'https://raw.githubusercontent.com/devohmycode/bodyshell/main';

interface RegistryFile {
  path: string;
  type: 'registry:ui';
  content: string;
}

interface Item {
  $schema: string;
  name: string;
  type: 'registry:ui';
  title: string;
  description: string;
  dependencies?: string[];
  files: RegistryFile[];
  cssVars?: { theme?: Record<string, string>; light?: Record<string, string>; dark?: Record<string, string> };
  css?: Record<string, unknown>;
  docs?: string;
  categories?: string[];
  meta: { template: string; module: string; components: string[]; api?: ComponentApi; examples?: Example[] };
}

export class RegistryError extends TemplateError {}

// ---------------------------------------------------------------- CSS helpers

/** Removes /* comments *\/ from CSS. */
function stripCssComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

/** The index just past the brace that closes the one at `open`. */
function closingBrace(text: string, open: number): number {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === '{') depth++;
    else if (text[i] === '}' && --depth === 0) return i + 1;
  }
  throw new RegistryError('Unbalanced braces in a stylesheet');
}

/** The top-level rules of a stylesheet: selector (or at-rule prelude) and body. */
function topLevelRules(css: string): { selector: string; body: string }[] {
  const text = stripCssComments(css);
  const rules: { selector: string; body: string }[] = [];
  let i = 0;
  while (i < text.length) {
    const open = text.indexOf('{', i);
    if (open < 0) break;
    const prelude = text.slice(i, open);
    // A statement at-rule (@import "x";) ends with a semicolon before any brace.
    const semi = prelude.lastIndexOf(';');
    const selector = (semi >= 0 ? prelude.slice(semi + 1) : prelude).trim();
    const end = closingBrace(text, open);
    rules.push({ selector, body: text.slice(open + 1, end - 1) });
    i = end;
  }
  return rules;
}

/** `--name: value;` declarations of a rule body (one level, comments removed). */
function declarations(body: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const part of stripCssComments(body).split(';')) {
    const colon = part.indexOf(':');
    if (colon < 0) continue;
    const name = part.slice(0, colon).trim();
    const value = part.slice(colon + 1).replace(/\s+/g, ' ').trim();
    if (name && value && !name.includes('{') && !name.includes('}')) out.set(name, value);
  }
  return out;
}

function ruleBody(css: string, selector: string, file: string): string {
  const rule = topLevelRules(css).find((r) => r.selector === selector);
  if (!rule) throw new RegistryError(`${file}: no "${selector}" rule`);
  return rule.body;
}

/** An @keyframes block of a stylesheet (at any depth) in the object form shadcn merges. */
function keyframes(css: string, name: string, file: string): Record<string, Record<string, string>> {
  const text = stripCssComments(css);
  const m = new RegExp(`@keyframes\\s+${name}\\s*\\{`).exec(text);
  if (!m) throw new RegistryError(`${file}: no @keyframes ${name}`);
  const open = m.index + m[0].length - 1;
  const inner = text.slice(open + 1, closingBrace(text, open) - 1);
  const steps: Record<string, Record<string, string>> = {};
  for (const r of topLevelRules(inner)) steps[r.selector.replace(/\s+/g, ' ')] = Object.fromEntries(declarations(r.body));
  return steps;
}

// ---------------------------------------------------------------- source helpers

/** Rewrites every import specifier of a source file through `map`. */
function rewriteImports(text: string, file: string, map: (spec: string) => string): string {
  const swap = (whole: string, spec: string) => whole.replace(spec, map(spec));
  if (file.endsWith('.css')) return text.replace(/@import\s+(?:url\()?\s*['"]([^'"]+)['"]/g, swap);
  return text
    .replace(/\bfrom\s*['"]([^'"\n]+)['"]/g, swap)
    .replace(/((?:^|[;\s])import\s*)['"]([^'"\n]+)['"]/g, (whole, _lead: string, spec: string) => swap(whole, spec))
    .replace(/\bimport\(\s*['"]([^'"\n]+)['"]\s*\)/g, swap);
}

/** Lines of a TypeScript object literal's section: the text between "  name: {" and its "  },". */
function sectionBody(text: string, section: string, file: string): string {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((l) => l === `  ${section}: {`);
  if (start < 0) throw new RegistryError(`${file}: no "${section}" section (a line "  ${section}: {")`);
  const end = lines.findIndex((l, i) => i > start && /^ {2}\},?$/.test(l));
  if (end < 0) throw new RegistryError(`${file}: the "${section}" section never closes`);
  return lines.slice(start + 1, end).join('\n');
}

interface Declaration {
  name: string;
  text: string;
}

/**
 * The top-level declarations written before `export const <name> =` (helpers such as
 * formatSeconds), each with the comments above it. Imports and the file's header comment are left out.
 */
function preamble(text: string, exportName: string, file: string): Declaration[] {
  const lines = text.split(/\r?\n/);
  const stop = lines.findIndex((l) => new RegExp(`^export const ${exportName}\\b`).test(l));
  if (stop < 0) throw new RegistryError(`${file}: no "export const ${exportName}"`);
  const out: Declaration[] = [];
  let pending: string[] = [];
  let current: Declaration | null = null;
  let i = 0;
  // The file's header: the comment lines it starts with.
  while (i < stop && lines[i]!.startsWith('//')) i++;
  for (const line of lines.slice(i, stop)) {
    if (line.startsWith('import ')) continue;
    const decl = /^(?:export\s+)?(?:const|let|function)\s+([A-Za-z_$][\w$]*)/.exec(line);
    if (decl) {
      current = { name: decl[1]!, text: [...pending, line].join('\n') };
      out.push(current);
      pending = [];
    } else if (current && /^[\s})\]]/.test(line) && line.trim() !== '') {
      current.text += `\n${line}`;
    } else if (line.trim() === '') {
      current = null;
      pending = [];
    } else {
      current = null;
      pending.push(line);
    }
  }
  return out;
}

/** The declarations a body uses, those they use included, in their original order. */
function usedDeclarations(decls: Declaration[], body: string): Declaration[] {
  const keep = new Set<string>();
  const uses = (text: string, name: string) => new RegExp(`(?<![\\w$.])${name.replace(/\$/g, '\\$')}(?![\\w$])`).test(text);
  let frontier = [body];
  while (frontier.length) {
    const next: string[] = [];
    for (const d of decls) {
      if (keep.has(d.name)) continue;
      if (frontier.some((t) => uses(t, d.name))) {
        keep.add(d.name);
        next.push(d.text);
      }
    }
    frontier = next;
  }
  return decls.filter((d) => keep.has(d.name));
}

/** Evaluates the object literal of a vue-i18n message file (plain strings only). */
function messageObject(text: string, file: string): Record<string, unknown> {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((l) => /^(export default|(export )?const \w+(: \w+)? =) \{$/.test(l));
  let end = -1;
  for (let i = lines.length - 1; i > start; i--) {
    if (/^\}/.test(lines[i]!)) {
      end = i;
      break;
    }
  }
  if (start < 0 || end < 0) throw new RegistryError(`${file}: cannot find the messages object`);
  const literal = ['{', ...lines.slice(start + 1, end), '}'].join('\n');
  try {
    return new Function(`return (${literal});`)() as Record<string, unknown>;
  } catch (e) {
    throw new RegistryError(`${file}: cannot read the messages (${(e as Error).message})`);
  }
}

function pick(source: Record<string, unknown>, path: string, into: Record<string, unknown>, file: string): void {
  const steps = path.split('.').filter(Boolean);
  let from: unknown = source;
  let to = into;
  steps.forEach((step, i) => {
    if (!from || typeof from !== 'object' || !(step in (from as object))) {
      throw new RegistryError(`${file}: no message "${path}"`);
    }
    from = (from as Record<string, unknown>)[step];
    if (i === steps.length - 1) to[step] = structuredClone(from);
    else to = (to[step] ??= {}) as Record<string, unknown>;
  });
}

// ---------------------------------------------------------------- one registry

class RegistryBuilder {
  readonly def: RegistryDef;
  readonly catalog: Catalog;
  readonly allModules: ReadonlySet<string>;
  readonly versions = new Map<string, string>();
  readonly dir: string;
  readonly aliases: Record<string, string>;
  /** components/ui/<folder>: the published files' root. */
  readonly root: string;
  private readonly cache = new Map<string, string>();

  constructor(
    readonly manifest: Manifest,
    readonly templateDir: string,
    /** Reads each component's API for its item and its page (needs loadApiParser()). */
    readonly withApi = true,
  ) {
    if (!manifest.components?.registry || !manifest.components.dir) throw new RegistryError(`${manifest.stack}: no registry`);
    this.def = manifest.components.registry;
    this.dir = manifest.components.dir;
    this.aliases = manifest.components.aliases ?? {};
    this.root = `components/ui/${this.def.folder ?? DEFAULT_FOLDER}`;
    this.catalog = loadCatalog(manifest, templateDir);
    this.allModules = new Set(Object.keys(manifest.modules));
    const pkg = JSON.parse(this.read('package.json')) as Record<string, Record<string, string> | undefined>;
    for (const field of ['devDependencies', 'dependencies']) {
      for (const [name, spec] of Object.entries(pkg[field] ?? {})) this.versions.set(name, spec);
    }
  }

  get vue(): boolean {
    return this.def.format === 'shadcn-vue';
  }

  get svelte(): boolean {
    return this.def.format === 'shadcn-svelte';
  }

  /** Vue and Svelte: the components bring their own stylesheet of tokens, renamed with a prefix. */
  get themed(): boolean {
    return this.vue || this.svelte;
  }

  /** Svelte: the template's i18n files, which the registry replaces with one module of its own. */
  private get i18nFiles(): Set<string> {
    const md = this.def.messages;
    return new Set(this.svelte && md?.module ? [md.module, md.en, md.fr] : []);
  }

  /** A template file as the full template has it: every module kept, marker lines removed. */
  read(file: string): string {
    let text = this.cache.get(file);
    if (text === undefined) {
      // Line feeds only: a checkout on Windows may give CRLF, and the registry must be the same on every system.
      const raw = readFileSync(join(this.templateDir, file), 'utf8').replace(/\r\n/g, '\n');
      text = applyMarkers(raw, this.allModules, file) ?? raw;
      this.cache.set(file, text);
    }
    return text;
  }

  /** Where a template file lands in a project, relative to the project's source folder. */
  target(file: string): string {
    if (file.startsWith(`${this.dir}/`)) return `${this.root}/${file.slice(this.dir.length + 1)}`;
    if (this.svelte && file === this.def.messages?.module) return `${this.root}/${this.def.sharedDir ?? 'shared'}/i18n.svelte.ts`;
    return `${this.root}/${this.def.sharedDir ?? 'shared'}/${posix.basename(file)}`;
  }

  private relativeSpec(from: string, to: string): string {
    let spec = posix.relative(posix.dirname(from), to).replace(/\.(tsx?|jsx?)$/, '');
    if (!spec.startsWith('.')) spec = `./${spec}`;
    return spec;
  }

  // ------------------------------------------------ Vue: tokens and messages

  private tokenNamesCache: Set<string> | null = null;

  /** Custom properties of the tokens stylesheet's :root that some component reads. */
  tokenNames(): Set<string> {
    if (this.tokenNamesCache) return this.tokenNamesCache;
    const t = this.def.tokens;
    const names = new Set<string>();
    if (t) {
      const defined = declarations(ruleBody(this.read(t.file), ':root', t.file));
      const used = new Set<string>();
      for (const c of this.catalog.components.values()) {
        for (const f of c.files) for (const m of this.read(f).matchAll(/var\(--([\w-]+)/g)) used.add(m[1]!);
      }
      for (const r of this.globalRules()) for (const m of r.body.matchAll(/var\(--([\w-]+)/g)) used.add(m[1]!);
      // A token written with others (--accent: var(--accent-h) var(--accent-s) 36%) brings them along.
      const dark = topLevelRules(this.read(t.file)).find((r) => r.selector === ':root.dark');
      const values = [...defined.entries(), ...(dark ? declarations(dark.body).entries() : [])];
      for (let grew = true; grew; ) {
        grew = false;
        for (const [name, value] of values) {
          if (!name.startsWith('--') || !used.has(name.slice(2))) continue;
          for (const m of value.matchAll(/var\(--([\w-]+)/g)) {
            if (!used.has(m[1]!)) {
              used.add(m[1]!);
              grew = true;
            }
          }
        }
      }
      for (const name of defined.keys()) if (name.startsWith('--') && used.has(name.slice(2))) names.add(name.slice(2));
    }
    this.tokenNamesCache = names;
    return names;
  }

  private globalRulesCache: { selector: string; body: string }[] | null = null;

  /**
   * Rules of the tokens stylesheet for classes that components' markup uses, reduced to the selectors
   * whose every class is used (".icon-button, .menu-button" keeps ".icon-button").
   */
  globalRules(): { selector: string; body: string }[] {
    if (this.globalRulesCache) return this.globalRulesCache;
    const t = this.def.tokens;
    const out: { selector: string; body: string }[] = [];
    if (t) {
      const used = new Set<string>();
      for (const c of this.catalog.components.values()) {
        for (const f of c.files) {
          if (!f.endsWith('.vue') && !f.endsWith('.svelte')) continue;
          for (const m of this.read(f).matchAll(/\sclass="([^"]+)"/g)) m[1]!.split(/\s+/).forEach((x) => used.add(x));
        }
      }
      for (const r of topLevelRules(this.read(t.file))) {
        if (r.selector.startsWith('@') || r.selector.startsWith(':root')) continue;
        const kept = r.selector
          .split(',')
          .map((part) => part.trim())
          .filter((part) => {
            const classes = [...part.matchAll(/\.([\w-]+)/g)].map((m) => m[1]!);
            return classes.length > 0 && classes.every((x) => used.has(x));
          });
        if (kept.length) out.push({ selector: kept.join(', '), body: r.body });
      }
    }
    this.globalRulesCache = out;
    return out;
  }

  private prefixTokens(text: string): string {
    const t = this.def.tokens;
    if (!t) return text;
    const names = this.tokenNames();
    return text.replace(/var\(--([\w-]+)(?=[\s,)])/g, (whole, name: string) => (names.has(name) ? `var(--${t.prefix}${name}` : whole));
  }

  private usesI18n(file: string): boolean {
    return /\buseI18n\s*\(/.test(this.read(file));
  }

  /** The vue-i18n keys components read: exact keys, or prefixes ending with "." for keys built at run time. */
  messageKeys(): string[] {
    const keys = new Set<string>();
    const i18nFiles = this.i18nFiles;
    for (const c of this.catalog.components.values()) {
      for (const f of c.files) {
        // Svelte: the template's i18n module defines t(); only the components' calls name keys.
        if (i18nFiles.has(f)) continue;
        for (const m of this.read(f).matchAll(/\bt\(\s*(['"`])([\w.-]*)(\$\{)?/g)) {
          const key = m[2]!;
          if (!key) continue;
          if (m[3]) keys.add(key.endsWith('.') ? key : `${key.slice(0, key.lastIndexOf('.') + 1)}`);
          else keys.add(key);
        }
      }
    }
    return [...keys].sort();
  }

  // ------------------------------------------------ publishing a file

  publish(file: string): string {
    let text = this.read(file);
    text = rewriteImports(text, file, (spec) => {
      const replaced = this.def.imports?.[spec];
      if (replaced) return replaced;
      const target = resolveImport(this.templateDir, file, spec, this.aliases);
      if (!target) return spec;
      return this.relativeSpec(this.target(file), this.target(target));
    });
    if (this.themed) {
      text = this.prefixTokens(text);
      const prefix = this.def.messages?.prefix;
      if (this.vue && prefix && file.endsWith('.vue') && this.usesI18n(file)) {
        text = text.replace(/\bt\((\s*)(['"`])(?=[\w.-])/g, `t($1$2${prefix}.`);
      }
      const ext = this.vue ? '.vue' : '.svelte';
      if (this.def.tokens && file.endsWith(ext)) {
        const spec = this.relativeSpec(this.target(file), `${this.root}/${this.def.sharedDir ?? 'shared'}/bodyshell.css`);
        // Vue: the first script. Svelte: the instance script, which opens with the description, not the module one.
        const scripts = [...text.matchAll(/<script\b((?:[^>"']|"[^"]*"|'[^']*')*)>\r?\n?/g)];
        const script = this.vue ? scripts[0] : (scripts.find((s) => !/(?:^|\s)module(?:\s|=|$)|context=["']module["']/.test(s[1]!)) ?? scripts[0]);
        if (script) {
          // After the comment that opens the script, which describes the component.
          let at = script.index + script[0].length;
          at += /^(?:[ \t]*\/\/[^\n]*\n)*/.exec(text.slice(at))![0].length;
          // Svelte scripts are indented: the import takes the indentation of the line it goes above.
          const indent = this.vue ? '' : (/^[ \t]*/.exec(text.slice(at))![0] || '  ');
          text = text.slice(0, at) + `${indent}import '${spec}'\n` + text.slice(at);
        } else {
          // A file without a script keeps its leading comment, the description, first.
          const lead = /^<!--[\s\S]*?-->\r?\n?/.exec(text)?.[0] ?? '';
          const open = this.vue ? '<script setup lang="ts">\nimport' : '<script lang="ts">\n  import';
          text = `${lead}${open} '${spec}'\n</script>\n\n${text.slice(lead.length)}`;
        }
      }
    }
    return text;
  }

  // ------------------------------------------------ generated files

  /** React: the components' labels in English and French, from the template's translations. */
  labelFiles(): RegistryFile[] {
    const l = this.def.labels;
    if (!l) return [];
    const shared = `${this.root}/${this.def.sharedDir ?? 'lib'}`;
    const enText = this.read(l.en);
    const frText = this.read(l.fr);
    // The template's insertion lines for `create-bodyshell new` mean nothing in a shadcn project.
    const plain = (body: string) => body.split('\n').filter((line) => !line.includes('(create-bodyshell new')).join('\n');
    const enBody = plain(sectionBody(enText, l.section, l.en));
    const frBody = plain(sectionBody(frText, l.section, l.fr));
    const enDecls = usedDeclarations(preamble(enText, 'en', l.en), enBody);
    const frDecls = usedDeclarations(preamble(frText, 'fr', l.fr), frBody);
    // Helpers fr.ts imports from en.ts (formatSeconds) come from labels-en.
    const frImports = preamble(enText, 'en', l.en)
      .filter((d) => /^export /m.test(d.text) && !frDecls.some((f) => f.name === d.name))
      .filter((d) => new RegExp(`(?<![\\w$.])${d.name}(?![\\w$])`).test([frBody, ...frDecls.map((x) => x.text)].join('\n')))
      .map((d) => d.name);
    const indent = (body: string) => body.split('\n').map((line) => (line.startsWith('  ') ? line.slice(2) : line)).join('\n');
    const en = [
      '// The texts of the Bodyshell components in English, for their `labels` property:',
      '//   <CodeBlock code={code} labels={en.code} />',
      `// labels-fr.ts has the French ones. Generated from the Bodyshell React template (${l.en}).`,
      '',
      ...enDecls.flatMap((d) => [d.text, '']),
      'export const en = {',
      indent(enBody),
      '};',
      '',
      'export type Labels = typeof en;',
      '',
    ].join('\n');
    const fr = [
      '// The texts of the Bodyshell components in French, for their `labels` property:',
      '//   <CodeBlock code={code} labels={fr.code} />',
      `// Generated from the Bodyshell React template (${l.fr}).`,
      frImports.length ? `import { ${frImports.join(', ')}, type Labels } from "./labels-en";` : 'import type { Labels } from "./labels-en";',
      '',
      ...frDecls.flatMap((d) => [d.text, '']),
      'export const fr: Labels = {',
      indent(frBody),
      '};',
      '',
    ].join('\n');
    return [
      { path: `${shared}/labels-en.ts`, type: 'registry:ui', content: en },
      { path: `${shared}/labels-fr.ts`, type: 'registry:ui', content: fr },
    ];
  }

  /** Vue: the tokens, light and dark, renamed with the prefix, and the global classes components use. */
  tokensFile(): RegistryFile | null {
    const t = this.def.tokens;
    if (!t) return null;
    const css = this.read(t.file);
    const names = this.tokenNames();
    const block = (selector: string) => {
      const decls = declarations(ruleBody(css, selector, t.file));
      return [...decls.entries()]
        .filter(([n]) => n.startsWith('--') && names.has(n.slice(2)))
        .map(([n, v]) => `  --${t.prefix}${n.slice(2)}: ${this.prefixTokens(v)};`);
    };
    const rules = this.globalRules();
    const lines = [
      '/*',
      ' * The design tokens of the Bodyshell components, light and dark (`.dark` on <html>), and the few',
      ' * global classes they use. Each component imports this file. Override the --' + t.prefix + '* variables',
      ` * in your own stylesheet to restyle them. Generated from the Bodyshell Vue template (${t.file}).`,
      ' */',
      ':root {',
      ...block(':root'),
      '}',
      '',
      ':root.dark {',
      ...block(':root.dark'),
      '}',
      ...rules.flatMap((r) => [
        '',
        `${r.selector.replace(/\s*,\s*/g, ',\n')} {`,
        ...[...declarations(r.body).entries()].map(([n, v]) => `  ${n}: ${this.prefixTokens(v)};`),
        '}',
      ]),
      '',
    ];
    return { path: `${this.root}/${this.def.sharedDir ?? 'shared'}/bodyshell.css`, type: 'registry:ui', content: lines.join('\n') };
  }

  /**
   * Svelte: the module the components import t() from, in place of the template's: the texts they read,
   * in English and French, and the language they speak.
   */
  svelteMessagesFile(): RegistryFile | null {
    const md = this.def.messages;
    if (!md?.module) return null;
    const subset = (file: string) => {
      const source = messageObject(this.read(file), file);
      const out: Record<string, unknown> = {};
      for (const key of this.messageKeys()) pick(source, key.replace(/\.$/, ''), out, file);
      return out;
    };
    const json = (v: unknown) => JSON.stringify(v, null, 2);
    const content = [
      '// The texts of the Bodyshell components in English and French, and the t() they read them with.',
      `// Generated from the Bodyshell Svelte template (${md.en}, ${md.fr}, ${md.module}).`,
      '//',
      '// The components speak French when the page is in French (<html lang="fr">), else English.',
      "// setBodyshellLanguage('fr') changes it, and they follow.",
      '',
      `export const en = ${json(subset(md.en))}`,
      '',
      `export const fr: typeof en = ${json(subset(md.fr))}`,
      '',
      "export type BodyshellLanguage = 'en' | 'fr'",
      '',
      '/** Values put into a text: `{name}` takes `name`, and `n` also picks the form of a "one | many" text. */',
      'export type MessageValues = Record<string, string | number>',
      '',
      'const catalogs: Record<BodyshellLanguage, typeof en> = { en, fr }',
      '',
      'function pageLanguage(): BodyshellLanguage {',
      "  const lang = typeof document === 'undefined' ? '' : document.documentElement.lang",
      "  return lang.toLowerCase().startsWith('fr') ? 'fr' : 'en'",
      '}',
      '',
      'const state = $state({ language: pageLanguage() })',
      '',
      '/** The language the components speak. */',
      'export function currentLanguage(): BodyshellLanguage {',
      '  return state.language',
      '}',
      '',
      '/** Makes the components speak this language. */',
      'export function setBodyshellLanguage(language: BodyshellLanguage): void {',
      '  state.language = language',
      '}',
      '',
      'function lookup(catalog: typeof en, key: string): string | undefined {',
      '  let node: unknown = catalog',
      "  for (const part of key.split('.')) {",
      "    if (typeof node !== 'object' || node === null) return undefined",
      '    node = (node as Record<string, unknown>)[part]',
      '  }',
      "  return typeof node === 'string' ? node : undefined",
      '}',
      '',
      '// "{n} file | {n} files": the plural rules of the language pick the form (French uses the singular for 0 and 1).',
      'function pickForm(text: string, values: MessageValues | undefined, language: BodyshellLanguage): string {',
      '  const forms = text.split(/\\s\\|\\s/)',
      '  if (forms.length < 2) return text',
      '  const count = Number(values?.n ?? values?.count ?? 0)',
      "  const index = new Intl.PluralRules(language).select(count) === 'one' ? 0 : 1",
      '  return forms[Math.min(index, forms.length - 1)] ?? text',
      '}',
      '',
      'function fill(text: string, values: MessageValues | undefined): string {',
      "  return text.replace(/\\{(?:'([^']*)'|(\\w+))\\}/g, (whole, literal: string | undefined, name: string | undefined) => {",
      '    if (literal !== undefined) return literal',
      '    const value = name === undefined ? undefined : values?.[name]',
      '    return value === undefined ? whole : String(value)',
      '  })',
      '}',
      '',
      '/** A text in the current language, with its values put in. */',
      'export function t(key: string, values?: MessageValues): string {',
      '  const language = currentLanguage()',
      '  const text = lookup(catalogs[language], key) ?? lookup(en, key) ?? key',
      '  return fill(pickForm(text, values, language), values)',
      '}',
      '',
    ].join('\n');
    return { path: this.target(md.module), type: 'registry:ui', content };
  }

  /** Vue: the texts components read with t(), in English and French, and helpers to install them. */
  messagesFile(): RegistryFile | null {
    if (this.svelte) return this.svelteMessagesFile();
    const md = this.def.messages;
    if (!md) return null;
    const prefix = md.prefix;
    if (!prefix) throw new RegistryError(`${this.manifest.stack}: "components.registry.messages" needs a "prefix" for shadcn-vue`);
    const en = messageObject(this.read(md.en), md.en);
    const fr = messageObject(this.read(md.fr), md.fr);
    const subset = (source: Record<string, unknown>, file: string) => {
      const out: Record<string, unknown> = {};
      for (const key of this.messageKeys()) pick(source, key.replace(/\.$/, ''), out, file);
      return { [prefix]: out };
    };
    const json = (v: unknown) => JSON.stringify(v, null, 2);
    const content = [
      `// The texts of the Bodyshell components in English and French, for vue-i18n: the components call`,
      `// t('${md.prefix}.…'). Generated from the Bodyshell Vue template (${md.en}, ${md.fr}).`,
      '//',
      '// An app without vue-i18n:    app.use(createBodyshellI18n())',
      '// An app with its own i18n:   installBodyshellMessages(i18n), and give createI18n the plural rules below',
      "import { createI18n } from 'vue-i18n'",
      '',
      `export const en = ${json(subset(en, md.en))}`,
      '',
      `export const fr: typeof en = ${json(subset(fr, md.fr))}`,
      '',
      'export const bodyshellMessages = { en, fr }',
      '',
      "/** The percentages the components show: n(0.42, 'percent'). */",
      'const percent = { percent: { style: \'percent\', maximumFractionDigits: 0 } } as const',
      'export const bodyshellNumberFormats = { en: percent, fr: percent }',
      '',
      '/** "1 file | {n} files": French uses the singular for 0 and 1, English only for 1. */',
      'export const bodyshellPluralRules = {',
      '  fr: (choice: number, choicesLength: number) => (choicesLength === 2 ? (choice > 1 ? 1 : 0) : Math.min(choice, choicesLength - 1)),',
      '}',
      '',
      'interface MessageTarget {',
      '  mergeLocaleMessage: (locale: string, message: Record<string, unknown>) => void',
      '  mergeNumberFormat: (locale: string, format: Record<string, unknown>) => void',
      '}',
      '',
      '/** Adds the texts and the number format to an i18n instance the app already has. */',
      'export function installBodyshellMessages(i18n: { global: unknown }): void {',
      '  const target = i18n.global as MessageTarget',
      '  for (const [locale, message] of Object.entries(bodyshellMessages)) target.mergeLocaleMessage(locale, message)',
      '  for (const [locale, format] of Object.entries(bodyshellNumberFormats)) target.mergeNumberFormat(locale, format)',
      '}',
      '',
      '/** An i18n instance with the components\' texts, for an app that has none yet. */',
      "export function createBodyshellI18n(locale: 'en' | 'fr' = 'en') {",
      '  return createI18n({',
      '    legacy: false,',
      '    locale,',
      "    fallbackLocale: 'en',",
      '    messages: bodyshellMessages,',
      '    numberFormats: bodyshellNumberFormats,',
      '    pluralRules: bodyshellPluralRules,',
      '  })',
      '}',
      '',
    ].join('\n');
    return { path: `${this.root}/${this.def.sharedDir ?? 'shared'}/messages.ts`, type: 'registry:ui', content };
  }

  // ------------------------------------------------ items

  dependencies(packages: string[]): string[] {
    const skip = new Set([...(this.def.peer ?? []), ...(this.def.dropDependencies ?? [])]);
    return packages
      .filter((p) => !skip.has(p))
      .map((p) => {
        const spec = this.versions.get(p);
        if (!spec) throw new RegistryError(`${this.manifest.stack}: "${p}" is imported but not in package.json`);
        // An exact version becomes a range from it, so that installing never downgrades a newer copy.
        return `${p}@${/^\d/.test(spec) ? `^${spec}` : spec}`;
      });
  }

  cssVars(): Item['cssVars'] {
    const c = this.def.cssVars;
    if (!c || !this.def.stylesheet) return undefined;
    const css = this.read(this.def.stylesheet);
    const values = (selector: string, names: string[] | undefined) => {
      if (!names?.length) return undefined;
      const decls = declarations(ruleBody(css, selector, this.def.stylesheet!));
      return Object.fromEntries(
        names.map((n) => {
          const v = decls.get(n);
          if (!v) throw new RegistryError(`${this.def.stylesheet}: "${selector}" has no ${n}`);
          return [n.replace(/^--/, ''), v];
        }),
      );
    };
    const out: NonNullable<Item['cssVars']> = {};
    if (c.theme) out.theme = Object.fromEntries(Object.entries(c.theme).map(([k, v]) => [k.replace(/^--/, ''), v]));
    const light = values(':root', c.light);
    const dark = values('.dark', c.dark);
    if (light) out.light = light;
    if (dark) out.dark = dark;
    return out;
  }

  css(): Item['css'] {
    if (!this.def.keyframes?.length || !this.def.stylesheet) return undefined;
    const css = this.read(this.def.stylesheet);
    return Object.fromEntries(this.def.keyframes.map((k) => [`@keyframes ${k}`, keyframes(css, k, this.def.stylesheet!)]));
  }

  /** What shadcn prints once the item is installed: its main props, where its texts come from, its page. */
  docs(component: Component, files: RegistryFile[], api?: ComponentApi): string | undefined {
    const lines: string[] = [];
    const main = api?.parts[0];
    if (main?.props.length) lines.push(`Props of ${main.name}: ${propsSummary(main)}`);
    if (this.vue && files.some((f) => f.path.endsWith('/messages.ts'))) {
      lines.push(
        `${component.title} reads its texts with vue-i18n (English and French in ${this.root}/${this.def.sharedDir ?? 'shared'}/messages.ts).`,
        'Without vue-i18n: `app.use(createBodyshellI18n())`. With your own instance: `installBodyshellMessages(i18n)`.',
      );
    } else if (this.svelte && files.some((f) => f.path.endsWith('/i18n.svelte.ts'))) {
      lines.push(
        `${component.title} shows its texts in English or French ($lib/${this.root}/${this.def.sharedDir ?? 'shared'}/i18n.svelte.ts): French when <html lang="fr">, else English.`,
        "`setBodyshellLanguage('fr')` from that file changes it.",
      );
    } else if (!this.vue && files.some((f) => f.path.endsWith('/labels-en.ts'))) {
      lines.push(`${component.title} takes its texts in its \`labels\` property: English and French sets are in ${this.root}/${this.def.sharedDir ?? 'lib'}/labels-en.ts and labels-fr.ts.`);
    }
    if (api) lines.push(`Its API: ${HOMEPAGE}/blob/main/registry/${this.manifest.stack}/docs/${component.name}.md`);
    return lines.length ? lines.join('\n') : undefined;
  }

  private examplesCache: Map<string, Example[]> | null = null;

  /** The components' examples, from the files the manifest lists as showing them. */
  examples(): Map<string, Example[]> {
    this.examplesCache ??= readExamples(this.manifest, this.templateDir);
    return this.examplesCache;
  }

  /** The Markdown page of a component, published beside the items in docs/. */
  page(c: Component, brings: string[], api: ComponentApi, examples: Example[]): string {
    const module = ownersOf(this.manifest, c.file)[0] ?? 'core';
    const target = this.target(c.file);
    const names = api.parts.map((p) => p.name);
    const importLine = this.vue
      ? `import ${names[0] ?? 'Component'} from '@/${target}'`
      : this.svelte
        ? `import ${names[0] ?? 'Component'} from '$lib/${target}'`
        : `import { ${names.join(', ')} } from "@/${target.replace(/\.(tsx?|jsx?)$/, '')}"`;
    const [framework, cli] = this.vue ? ['Vue', 'shadcn-vue'] : this.svelte ? ['Svelte', 'shadcn-svelte'] : ['React', 'shadcn'];
    // shadcn-svelte knows no named registry: it takes the item's URL.
    const source = this.svelte ? `${RAW}/registry/${this.manifest.stack}/${c.name}.json` : `@bodyshell/${c.name}`;
    const facts = [
      `**Module:** \`${module}\` of the ${framework} template`,
      `**Install:** \`npx ${cli}@latest add ${source}\`, or \`npx create-bodyshell add ${c.name}\` in a project made by create-bodyshell`,
      `**Import:** \`${importLine}\``,
    ];
    if (brings.length) facts.push(`**Brings along:** ${brings.map((n) => `\`${n}\``).join(', ')}`);
    let textsNote: string | undefined;
    if (api.texts?.via === 'labels') textsNote = `English and French sets are in \`${this.root}/${this.def.sharedDir ?? 'lib'}/labels-en.ts\` and \`labels-fr.ts\`.`;
    if (api.texts?.via === 'i18n' && this.def.messages) {
      textsNote = this.svelte
        ? `The registry publishes them, in English and French, in \`$lib/${this.root}/${this.def.sharedDir ?? 'shared'}/i18n.svelte.ts\`; \`setBodyshellLanguage('fr')\` from that file switches them.`
        : `The registry publishes them under \`${this.def.messages.prefix}.\`, in English and French, in \`${this.root}/${this.def.sharedDir ?? 'shared'}/messages.ts\`.`;
    }
    const description = componentDescription(this.read(c.file), Infinity) || c.description;
    const stack = this.manifest.stack;
    const shown = examples.map((e) => ({
      code: e.code,
      lang: this.vue ? 'vue' : this.svelte ? 'svelte' : 'tsx',
      source: `From [\`templates/${stack}/${e.file}\`](${HOMEPAGE}/blob/main/templates/${stack}/${e.file}#L${e.line}), where it builds and runs; the names it uses without defining them come from that page.`,
    }));
    return apiPage({
      title: c.title,
      description,
      facts,
      api,
      ...(textsNote ? { textsNote } : {}),
      ...(this.svelte ? { i18n: 'message' } : {}),
      ...(shown.length ? { examples: shown } : {}),
    });
  }

  build(): Map<string, string> {
    const schema = this.vue ? 'https://shadcn-vue.com/schema' : this.svelte ? 'https://shadcn-svelte.com/schema' : 'https://ui.shadcn.com/schema';
    // shadcn-svelte places a file at its `target`, under the project's ui folder, and wants no `path` in an item.
    const uiFolder = (path: string) => path.replace(/^components\/ui\//, '');
    const published = (f: RegistryFile) => (this.svelte ? { target: uiFolder(f.path), type: f.type, content: f.content } : f);
    const listed = (f: RegistryFile) => (this.svelte ? { path: f.path, type: f.type, target: uiFolder(f.path) } : { path: f.path, type: f.type });
    const i18nFiles = this.i18nFiles;
    const labels = this.labelFiles();
    const tokens = this.tokensFile();
    const messages = this.messagesFile();
    const cssVars = this.cssVars();
    const css = this.css();
    const out = new Map<string, string>();
    const index: unknown[] = [];

    // Two template files must not land on the same path.
    const seen = new Map<string, string>();
    for (const c of this.catalog.components.values()) {
      for (const f of c.files) {
        const t = this.target(f);
        const other = seen.get(t);
        if (other && other !== f) throw new RegistryError(`${f} and ${other} would both be published as ${t}`);
        seen.set(t, f);
      }
    }

    for (const c of this.catalog.components.values()) {
      const closure = this.catalog.closure([c.name]);
      const own = closure.files.filter((f) => !i18nFiles.has(f));
      const files: RegistryFile[] = own.map((f) => ({ path: this.target(f), type: 'registry:ui', content: this.publish(f) }));
      const sources = own.map((f) => this.read(f)).join('\n');
      if (labels.length && /\blabels\b/.test(sources)) files.push(...labels);
      if (tokens) files.push(tokens);
      const readsTexts = this.svelte ? closure.files.includes(this.def.messages?.module ?? '') : closure.files.some((f) => this.usesI18n(f));
      if (messages && readsTexts) files.push(messages);
      files.sort((a, b) => (a.path === this.target(c.file) ? -1 : b.path === this.target(c.file) ? 1 : a.path.localeCompare(b.path)));

      const module = ownersOf(this.manifest, c.file)[0] ?? 'core';
      const item: Item = {
        $schema: `${schema}/registry-item.json`,
        name: c.name,
        type: 'registry:ui',
        title: c.title,
        description: c.description || `${c.title}, from the Bodyshell ${this.manifest.stack} template.`,
        files,
        categories: [module],
        meta: { template: this.manifest.stack, module, components: closure.components.filter((n) => n !== c.name) },
      };
      const deps = this.dependencies(closure.npm);
      if (deps.length) item.dependencies = deps;
      if (cssVars) item.cssVars = cssVars;
      if (css) item.css = css;
      const api = this.withApi ? readApi(c.file, this.read(c.file)) : undefined;
      if (api) {
        const examples = this.examples().get(c.name) ?? [];
        item.meta.api = api;
        if (examples.length) item.meta.examples = examples;
        out.set(`docs/${c.name}.md`, this.page(c, item.meta.components, api, examples));
      }
      const docs = this.docs(c, files, api);
      if (docs) item.docs = docs;
      // Key order of the published JSON: what a reader looks for first.
      const ordered = {
        $schema: item.$schema,
        name: item.name,
        type: item.type,
        title: item.title,
        description: item.description,
        categories: item.categories,
        ...(item.dependencies ? { dependencies: item.dependencies } : {}),
        ...(item.docs ? { docs: item.docs } : {}),
        meta: item.meta,
        files: item.files.map(published),
        ...(item.cssVars ? { cssVars: item.cssVars } : {}),
        ...(item.css ? { css: item.css } : {}),
      };
      out.set(`${c.name}.json`, JSON.stringify(ordered, null, 2) + '\n');
      index.push({
        name: item.name,
        type: item.type,
        title: item.title,
        description: item.description,
        // shadcn-svelte's registry.json takes no categories, and wants registryDependencies even when empty.
        ...(this.svelte ? {} : { categories: item.categories }),
        ...(item.dependencies ? { dependencies: item.dependencies } : {}),
        ...(this.svelte ? { registryDependencies: [] } : {}),
        files: item.files.map(listed),
      });
    }
    out.set(
      'registry.json',
      JSON.stringify({ $schema: `${schema}/registry.json`, name: this.def.name, homepage: HOMEPAGE, items: index }, null, 2) + '\n',
    );
    return out;
  }
}

/**
 * Builds the registry files of one template, by path: the items, registry.json and, unless `api` is false,
 * a page per component under docs/ (reading the API needs loadApiParser() first).
 */
export function buildRegistry(manifest: Manifest, templateDir: string, options: { api?: boolean } = {}): Map<string, string> {
  if (manifest.components?.registry?.format === 'native') return buildNativeRegistry(manifest, templateDir);
  return new RegistryBuilder(manifest, templateDir, options.api ?? true).build();
}

/** The number of items among a registry's files. */
export function itemCount(files: ReadonlyMap<string, string>): number {
  return [...files.keys()].filter((name) => name.endsWith('.json') && name !== 'registry.json' && !name.includes('/')).length;
}

/**
 * Writes the registry of every template that has one (web and native) under `outDir/<stack>/`, or with `check`, compares them
 * with what is there and reports any difference (for CI).
 */
export function buildRegistries(o: { repoRoot: string; outDir: string; stack?: string; check: boolean; log: (msg: string) => void }): boolean {
  let ok = true;
  const manifests = localStacks(o.repoRoot).filter((m) => m.components?.registry && (!o.stack || m.stack === o.stack));
  if (!manifests.length) {
    o.log('No template publishes a registry.');
    return false;
  }
  for (const m of manifests) {
    let files: Map<string, string>;
    try {
      files = buildRegistry(m, join(o.repoRoot, 'templates', m.stack));
    } catch (e) {
      o.log(`  ✗ ${m.stack}: ${(e as Error).message}`);
      ok = false;
      continue;
    }
    const dir = join(o.outDir, m.stack);
    const existing = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')) : [];
    const docsDir = join(dir, 'docs');
    if (existsSync(docsDir)) existing.push(...readdirSync(docsDir).filter((f) => f.endsWith('.md')).map((f) => `docs/${f}`));
    const count = itemCount(files);
    if (o.check) {
      const problems: string[] = [];
      for (const [name, content] of files) {
        const path = join(dir, name);
        if (!existsSync(path)) problems.push(`${name} is missing`);
        else if (readFileSync(path, 'utf8') !== content) problems.push(`${name} is out of date`);
      }
      for (const name of existing) if (!files.has(name)) problems.push(`${name} has no component any more`);
      if (problems.length) {
        ok = false;
        o.log(`  ✗ ${m.stack}: ${problems.slice(0, 8).join('; ')}${problems.length > 8 ? `; and ${problems.length - 8} more` : ''}`);
        o.log('    Run "node dist/cli.js registry --source ../.." in packages/create-bodyshell and commit the result.');
      } else o.log(`  ✓ ${m.stack}: ${count} components and their pages, up to date`);
      continue;
    }
    for (const name of existing) if (!files.has(name)) rmSync(join(dir, name));
    for (const [name, content] of files) {
      mkdirSync(dirname(join(dir, name)), { recursive: true });
      writeFileSync(join(dir, name), content);
    }
    o.log(`  ✓ ${m.stack}: ${count} components and their pages written to ${dir}`);
  }
  return ok;
}

