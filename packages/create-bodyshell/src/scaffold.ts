// `create-bodyshell new page <name>` and `new component <name>`, in a project made from the React or Vue
// template: the file, shaped as the template's own, its texts in English and French, and its place in the
// navigation or in the gallery. Each addition goes above a line the template marks for it ("New pages above
// (create-bodyshell new page)."), where a person would put it; nothing is written unless every line is found.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { BodyshellError, type ErrorCode, type ErrorExtra } from './errors.js';

/** E_USAGE for a name or a text it cannot write; E_EXISTS, E_MISSING_ANCHOR and E_UNSUPPORTED otherwise. */
export class ScaffoldError extends BodyshellError {
  constructor(message: string, code: ErrorCode = 'E_USAGE', extra: ErrorExtra = {}) {
    super(code, message, extra);
  }
}

export interface NewOptions {
  kind: 'page' | 'component';
  name: string;
  /** The English name shown in the interface (default: from the name). */
  title?: string;
  /** The French one (default: the English one, to translate). */
  titleFr?: string;
  /** What the page or component is for: the comment its file opens with. */
  description?: string;
  /** A page's icon in the navigation, a Lucide name such as "FileText". */
  icon?: string;
}

export interface NewResult {
  /** Files written or changed, relative to the project. */
  files: string[];
  /** What is left for a person or an agent to do. */
  notes: string[];
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The forms of a name: "time-sheets", "timeSheets", "TimeSheets", "Time sheets". */
export function nameForms(raw: string): { kebab: string; camel: string; pascal: string; title: string } {
  const words = raw
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((w) => w.toLowerCase());
  if (!words.length || !/^[a-z]/.test(words[0]!)) throw new ScaffoldError(`"${raw}" is not a name: letters, digits and dashes, starting with a letter`);
  return {
    kebab: words.join('-'),
    camel: words[0] + words.slice(1).map(cap).join(''),
    pascal: words.map(cap).join(''),
    title: cap(words.join(' ')),
  };
}

/**
 * A text shown in the interface, on one line, with typographic apostrophes (as the templates' French texts
 * have them); without what a string, an attribute or a vue-i18n message would need escaped.
 */
function plainText(label: string, what: string, vue: boolean): string {
  const text = label.trim().replace(/'/g, '’');
  if (!text) throw new ScaffoldError(`${what} is empty`);
  if ((vue ? /["`\\<>{}@$|\r\n]/ : /["`\\<>{}\r\n]/).test(text)) {
    throw new ScaffoldError(`${what} cannot hold double quotes, backticks, backslashes, braces, angle brackets${vue ? ', @, $, |' : ''} or line breaks: "${label}"`);
  }
  return text;
}

/** The comment a file opens with: one sentence on one line. */
function sentence(text: string): string {
  const one = text.trim();
  if (!one || /[\r\n]/.test(one)) throw new ScaffoldError('A description is one sentence on one line');
  return /[.!?…]$/.test(one) ? one : `${one}.`;
}

/** The end of an import: its module, after `from` or alone (`import './gallery.css'`). */
const MODULE_END = /(?:from\s+|^import\s+)(['"])([^'"]+)\1;?\s*$/;

interface ImportAt {
  start: number;
  end: number;
  module: string;
}

/** A file's imports, each from its first line to the line that names its module. */
function importsOf(lines: string[]): ImportAt[] {
  const found: ImportAt[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (!/^import\s/.test(lines[i]!)) continue;
    let end = i;
    while (end < lines.length && !MODULE_END.test(lines[end]!)) end++;
    if (end === lines.length) break;
    found.push({ start: i, end, module: MODULE_END.exec(lines[end]!)![2]! });
    i = end;
  }
  return found;
}

const folderOf = (module: string) => module.slice(0, module.lastIndexOf('/') + 1);

/** Edits gathered in memory and written together, so that a missing line leaves the project untouched. */
class Edits {
  private readonly texts = new Map<string, string>();
  private readonly created = new Set<string>();

  constructor(private readonly root: string) {}

  private read(file: string): string {
    const known = this.texts.get(file);
    if (known !== undefined) return known;
    const path = join(this.root, file);
    if (!existsSync(path)) throw new ScaffoldError(`${file} is missing from the project`, 'E_MISSING_ANCHOR');
    return readFileSync(path, 'utf8');
  }

  has(file: string): boolean {
    return this.texts.has(file) || existsSync(join(this.root, file));
  }

  includes(file: string, text: string): boolean {
    return this.has(file) && this.read(file).includes(text);
  }

  create(file: string, text: string): void {
    if (this.has(file)) throw new ScaffoldError(`${file} already exists`, 'E_EXISTS', { details: { file } });
    this.texts.set(file, text);
    this.created.add(file);
  }

  /** Puts lines above the line that holds `anchor`, at its indentation. */
  above(file: string, anchor: string, lines: string[]): void {
    const text = this.read(file);
    const eol = text.includes('\r\n') ? '\r\n' : '\n';
    const all = text.split(/\r?\n/);
    const at = all.findIndex((l) => l.includes(anchor));
    if (at < 0) {
      throw new ScaffoldError(`${file} has no line "${anchor}" (a project made before create-bodyshell marked it): follow the recipe of AGENTS.md instead`, 'E_MISSING_ANCHOR', {
        details: { file, line: anchor },
      });
    }
    const indent = /^\s*/.exec(all[at]!)![0];
    all.splice(at, 0, ...lines.map((l) => (l ? indent + l : l)));
    this.texts.set(file, all.join(eol));
  }

  private lines(file: string): { all: string[]; eol: string } {
    const text = this.read(file);
    return { all: text.split(/\r?\n/), eol: text.includes('\r\n') ? '\r\n' : '\n' };
  }

  /**
   * Adds an import, unless the file imports that module already: in alphabetical order among the imports
   * from the same folder, or after the last import.
   */
  importLine(file: string, line: string): void {
    const module = MODULE_END.exec(line)![2]!;
    const { all, eol } = this.lines(file);
    const imports = importsOf(all);
    if (imports.some((i) => i.module === module)) return;
    const folder = folderOf(module);
    const peers = folder ? imports.filter((i) => folderOf(i.module) === folder) : [];
    const next = peers.find((i) => i.module.toLowerCase() > module.toLowerCase());
    const last = (peers.length ? peers : imports).at(-1);
    const at = next ? next.start : last ? last.end + 1 : all.findIndex((l) => l.startsWith('<script')) + 1;
    all.splice(at, 0, line);
    this.texts.set(file, all.join(eol));
  }

  /**
   * Imports `name` from `module` and gives the name to use: into the file's `import { … }` from that module
   * when it has one, in alphabetical order (else as `line`, with NAME replaced); as `alias` when the file
   * already holds another `name`.
   */
  namedImport(file: string, name: string, module: string, line: string, alias: string): string {
    const { all, eol } = this.lines(file);
    const own = importsOf(all).find((i) => i.module === module && /^import\s*\{/.test(all[i.start]!));
    const specs = own
      ? all
          .slice(own.start, own.end + 1)
          .map((l) => l.replace(/\/\/.*$/, ''))
          .join(' ')
          .replace(/^import\s*\{|\}\s*from.*$/g, '')
          .split(',')
      : [];
    const imported = (s: string) => s.trim().replace(/^type\s+/, '').split(/\s+as\s+/);
    if (specs.some((s) => imported(s)[0] === name && imported(s).length === 1)) return name;
    const taken = new RegExp(`\\b${name}\\b`).test(all.join('\n'));
    const spec = taken ? `${name} as ${alias}` : name;
    const local = taken ? alias : name;
    if (!own) {
      this.importLine(file, line.replace('NAME', spec));
      return local;
    }
    const key = (s: string) => (imported(s)[0] ?? '').toLowerCase();
    if (own.start === own.end) {
      // On one line: import { A, B } from "module";
      const list = specs.map((s) => s.trim()).filter(Boolean);
      const at = list.findIndex((s) => key(s) > key(spec));
      list.splice(at < 0 ? list.length : at, 0, spec);
      all[own.start] = all[own.start]!.replace(/\{[^}]*\}/, `{ ${list.join(', ')} }`);
    } else {
      // Over several lines, a name a line.
      const body = all.slice(own.start + 1, own.end).map((l, k) => ({ l, k })).filter(({ l }) => /^\s+[\w$]/.test(l));
      const indent = body.length ? /^\s*/.exec(body[0]!.l)![0] : '  ';
      const next = body.find(({ l }) => key(l.replace(/,\s*$/, '')) > key(spec));
      const last = body.at(-1);
      if (!next && last && !/,\s*$/.test(last.l)) all[own.start + 1 + last.k] = `${last.l.replace(/\s*$/, '')},`;
      all.splice(own.start + 1 + (next ? next.k : own.end - own.start - 1), 0, `${indent}${spec},`);
    }
    this.texts.set(file, all.join(eol));
    return local;
  }

  write(): string[] {
    for (const [file, text] of this.texts) writeFileSync(join(this.root, file), text);
    return [...this.texts.keys()].map((f) => (this.created.has(f) ? `${f} (new)` : f));
  }
}

const PAGE_ANCHOR = 'New pages above (create-bodyshell new page)';
const PAGE_NAME_ANCHOR = 'New page names above (create-bodyshell new page)';
const PAGE_TEXT_ANCHOR = "New pages' texts above (create-bodyshell new page)";
const COMPONENT_ANCHOR = 'New components above (create-bodyshell new component)';
const COMPONENT_TEXT_ANCHOR = "New components' texts above (create-bodyshell new component)";
const VUE_TEXT_ANCHOR = "New pages' and components' texts above (create-bodyshell new)";

const INTRO = { en: 'This page is ready for its content.', fr: 'Cette page attend son contenu.' };

export function scaffold(projectDir: string, template: string, o: NewOptions): NewResult {
  if (template !== 'react' && template !== 'vue') {
    throw new ScaffoldError(`"new" makes pages and components in React and Vue projects; for a ${template} project, follow the recipes of AGENTS.md`, 'E_UNSUPPORTED');
  }
  const n = nameForms(o.name);
  const title = plainText(o.title ?? n.title, 'A title', template === 'vue');
  const titleFr = plainText(o.titleFr ?? title, 'A French title', template === 'vue');
  const description = o.description ? sentence(o.description) : undefined;
  const icon = o.icon ?? 'FileText';
  if (!/^[A-Z][A-Za-z0-9]*$/.test(icon)) throw new ScaffoldError(`"${icon}" is not a Lucide icon name, such as "FileText"`);
  const edits = new Edits(projectDir);
  const notes: string[] = [];
  if (!o.titleFr) notes.push(`The French text is the English one: translate "${titleFr}" in src/i18n/fr.ts.`);

  const react = template === 'react';
  if (o.kind === 'page') {
    for (const f of ['src/router.ts', react ? 'src/Sidebar.tsx' : 'src/layouts/NavRail.vue']) {
      if (edits.includes(f, `/${n.kebab}"`) || edits.includes(f, `/${n.kebab}'`)) throw new ScaffoldError(`${f} already has a page at /${n.kebab}`, 'E_EXISTS', { details: { file: f } });
    }
    if (edits.includes('src/i18n/en.ts', `\n  ${n.camel}: {`)) throw new ScaffoldError(`src/i18n/en.ts already has a "${n.camel}" section of texts`, 'E_EXISTS', { details: { file: 'src/i18n/en.ts' } });
    const what = description ?? `the ${title.toLowerCase()} page: say here what it is for.`;
    if (react) {
      edits.create(`src/pages/${n.pascal}Page.tsx`, [
        `// ${cap(what)}`,
        'import { useI18n } from "../i18n/index.ts";',
        '',
        `export function ${n.pascal}Page() {`,
        '  const { t } = useI18n();',
        '  return (',
        '    <div className="h-full overflow-y-auto">',
        '      <div className="mx-auto grid max-w-4xl gap-8 px-4 py-8">',
        '        <header className="grid gap-2">',
        `          <h1 className="text-2xl font-semibold tracking-tight">{t.pages.${n.camel}}</h1>`,
        `          <p className="max-w-prose text-sm text-muted-foreground">{t.${n.camel}.intro}</p>`,
        '        </header>',
        '      </div>',
        '    </div>',
        '  );',
        '}',
        '',
      ].join('\n'));
      edits.importLine('src/router.ts', `import { ${n.pascal}Page } from "./pages/${n.pascal}Page.tsx";`);
      edits.above('src/router.ts', PAGE_ANCHOR, [`createRoute({ getParentRoute: () => rootRoute, path: "/${n.kebab}", component: ${n.pascal}Page }),`]);
      const iconName = edits.namedImport('src/Sidebar.tsx', `${icon}Icon`, 'lucide-react', 'import { NAME } from "lucide-react";', `${n.pascal}PageIcon`);
      edits.above('src/Sidebar.tsx', PAGE_ANCHOR, [`{ to: "/${n.kebab}", page: "${n.camel}", icon: ${iconName} },`]);
      for (const [file, name, intro] of [
        ['src/i18n/en.ts', title, INTRO.en],
        ['src/i18n/fr.ts', titleFr, INTRO.fr],
      ] as const) {
        edits.above(file, PAGE_NAME_ANCHOR, [`${n.camel}: "${name}",`]);
        edits.above(file, PAGE_TEXT_ANCHOR, [`${n.camel}: {`, `  intro: "${intro}",`, '},']);
      }
    } else {
      edits.create(`src/pages/${n.pascal}Page.vue`, [
        '<script setup lang="ts">',
        `// ${cap(what)}`,
        "import { useI18n } from 'vue-i18n'",
        '',
        'const { t } = useI18n()',
        '</script>',
        '',
        '<template>',
        `  <div class="${n.kebab}-page">`,
        `    <div class="${n.kebab}-page__inner">`,
        `      <h1 class="shell__title">{{ t('pages.${n.camel}') }}</h1>`,
        `      <p class="${n.kebab}-page__lead">{{ t('${n.camel}.intro') }}</p>`,
        '    </div>',
        '  </div>',
        '</template>',
        '',
        '<style scoped>',
        `.${n.kebab}-page {`,
        '  height: 100%;',
        '  overflow: auto;',
        '}',
        '',
        `.${n.kebab}-page__inner {`,
        '  width: min(920px, calc(100% - 48px));',
        '  margin: 0 auto;',
        '  padding: 28px 0 40px;',
        '}',
        '',
        `.${n.kebab}-page__lead {`,
        '  margin: 10px 0 20px;',
        '  color: hsl(var(--muted));',
        '  font-size: 0.9rem;',
        '}',
        '</style>',
        '',
      ].join('\n'));
      edits.above('src/appearance/types.ts', PAGE_ANCHOR, [`| '${n.camel}'`]);
      edits.above('src/appearance/defaults.ts', PAGE_ANCHOR, [`'${n.camel}',`]);
      edits.above('src/router.ts', PAGE_ANCHOR, [
        '{',
        `  path: '/${n.kebab}',`,
        `  name: '${n.camel}',`,
        `  component: () => import('@/pages/${n.pascal}Page.vue'),`,
        `  meta: { page: '${n.camel}' },`,
        '},',
      ]);
      const iconName = edits.namedImport('src/layouts/NavRail.vue', icon, '@lucide/vue', "import { NAME } from '@lucide/vue'", `${n.pascal}PageIcon`);
      edits.above('src/layouts/NavRail.vue', PAGE_ANCHOR, [`{ name: '${n.camel}', icon: ${iconName} },`]);
      for (const [file, name, intro] of [
        ['src/i18n/en.ts', title, INTRO.en],
        ['src/i18n/fr.ts', titleFr, INTRO.fr],
      ] as const) {
        edits.above(file, PAGE_NAME_ANCHOR, [`${n.camel}: '${name}',`]);
        edits.above(file, VUE_TEXT_ANCHOR, [`${n.camel}: {`, `  intro: '${intro}',`, '},']);
      }
    }
    if (!description) notes.push(`Say what the page is for in the comment that opens src/pages/${n.pascal}Page.${react ? 'tsx' : 'vue'}.`);
    return { files: edits.write(), notes };
  }

  // A component.
  const file = react ? `src/components/ui/${n.kebab}.tsx` : `src/components/ui/${n.pascal}.vue`;
  const what = description ?? `${title}: say here what it shows and what it is for.`;
  if (react) {
    if (edits.includes('src/i18n/en.ts', `\n    ${n.camel}: {`)) throw new ScaffoldError(`src/i18n/en.ts already has texts named "${n.camel}" in ui`, 'E_EXISTS', { details: { file: 'src/i18n/en.ts' } });
    edits.create(file, [
      `// ${cap(what)}`,
      'import { cn } from "cn";',
      'import type { ComponentProps } from "react";',
      '',
      `function ${n.pascal}({`,
      '  className,',
      '  labels,',
      '  ...props',
      '}: ComponentProps<"div"> & {',
      `  /** What it says, in the language in use: \`t.ui.${n.camel}\`. */`,
      '  readonly labels: { readonly title: string };',
      '}) {',
      '  return (',
      '    <div',
      `      data-slot="${n.kebab}"`,
      '      className={cn("rounded-lg border bg-card p-3 text-sm text-card-foreground", className)}',
      '      {...props}',
      '    >',
      '      {labels.title}',
      '    </div>',
      '  );',
      '}',
      '',
      `export { ${n.pascal} };`,
      '',
    ].join('\n'));
    for (const [f, label] of [
      ['src/i18n/en.ts', title],
      ['src/i18n/fr.ts', titleFr],
    ] as const) {
      edits.above(f, COMPONENT_TEXT_ANCHOR, [`${n.camel}: {`, `  title: "${label}",`, '},']);
    }
    if (edits.has('src/pages/ComponentsPage.tsx')) {
      edits.importLine('src/pages/ComponentsPage.tsx', `import { ${n.pascal} } from "../components/ui/${n.kebab}.tsx";`);
      edits.above('src/pages/ComponentsPage.tsx', COMPONENT_ANCHOR, [
        `<Section title="${title}">`,
        '  <Row>',
        `    <${n.pascal} labels={t.ui.${n.camel}} />`,
        '  </Row>',
        '</Section>',
      ]);
    }
  } else {
    if (edits.includes('src/i18n/en.ts', `\n  ${n.camel}: {`)) throw new ScaffoldError(`src/i18n/en.ts already has a "${n.camel}" section of texts`, 'E_EXISTS', { details: { file: 'src/i18n/en.ts' } });
    edits.create(file, [
      '<script setup lang="ts">',
      `// ${cap(what)}`,
      "import { useI18n } from 'vue-i18n'",
      '',
      'defineProps<{',
      `  /** What it says; left out, the message \`${n.camel}.title\` in the language in use. */`,
      '  title?: string',
      '}>()',
      '',
      'const { t } = useI18n()',
      '</script>',
      '',
      '<template>',
      `  <div class="${n.kebab}">{{ title ?? t('${n.camel}.title') }}</div>`,
      '</template>',
      '',
      '<style scoped>',
      `.${n.kebab} {`,
      '  border: 1px solid hsl(var(--line));',
      '  border-radius: var(--radius);',
      '  background: hsl(var(--panel));',
      '  color: hsl(var(--fg));',
      '  padding: 12px;',
      '  font-size: 13px;',
      '}',
      '</style>',
      '',
    ].join('\n'));
    for (const [f, label] of [
      ['src/i18n/en.ts', title],
      ['src/i18n/fr.ts', titleFr],
    ] as const) {
      edits.above(f, VUE_TEXT_ANCHOR, [`${n.camel}: {`, `  title: '${label}',`, '},']);
    }
    if (edits.has('src/pages/ComponentsPage.vue')) {
      edits.importLine('src/pages/ComponentsPage.vue', `import ${n.pascal} from '@/components/ui/${n.pascal}.vue'`);
      edits.importLine('src/pages/ComponentsPage.vue', "import GallerySection from './gallery/GallerySection.vue'");
      edits.above('src/pages/ComponentsPage.vue', COMPONENT_ANCHOR, [
        `<GallerySection title="${title}" files="${n.pascal}">`,
        `  <${n.pascal} />`,
        '</GallerySection>',
      ]);
    }
  }
  if (!description) notes.push(`Say what the component shows and is for in the comment that opens ${file}.`);
  return { files: edits.write(), notes };
}
