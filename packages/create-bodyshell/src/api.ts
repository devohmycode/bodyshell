// The API of a component, read from its source without running it: the properties of each component a
// file exports, with their types, defaults and comments; for Vue, its events, slots and v-models; for
// Svelte, its bindable props; and the texts it shows. The registry publishes it with each item (`meta.api`) and as a Markdown page, which
// `create-bodyshell show` prints.
//
// Reading needs @babel/parser, a development dependency of this package: `loadApiParser()` loads it once,
// before the registry is built, so that the commands an app's author runs never need it.

export interface ApiProp {
  name: string;
  /** The type as written, on one line. */
  type: string;
  required: boolean;
  /** The default value as written. */
  default?: string;
  description?: string;
  /** Vue: the directive that binds it, "v-model" or "v-model:open"; Svelte: "bind:open". */
  model?: string;
}

export interface ApiInherit {
  /** As written: `React.ComponentProps<"div">`. */
  type: string;
  /** The package it comes from, when the file imports it: "react". */
  from?: string;
}

export interface ApiPart {
  /** The name a project imports: "DialogContent". */
  name: string;
  props: ApiProp[];
  /** Types whose properties it takes as well. */
  inherits: ApiInherit[];
  /** Its type parameters, as written: `Row extends Record<string, unknown>`. */
  generic?: string;
}

/** A type the file exports beside its components: its fields, or what it is when it is not an object. */
export interface ApiType {
  name: string;
  description?: string;
  fields?: ApiProp[];
  /** For a type that is not an object, as written: `"running" | "done"`. */
  type?: string;
}

export interface ApiEvent {
  name: string;
  /** The values it carries, as written: "index: number". */
  payload: string;
  description?: string;
}

export interface ApiSlot {
  name: string;
  /** What it hands to its content: a type as written, or the names of its bound properties. */
  props: string;
  description?: string;
}

export interface ComponentApi {
  parts: ApiPart[];
  types?: ApiType[];
  events?: ApiEvent[];
  slots?: ApiSlot[];
  /** React: the keys of its `labels` property; Vue and Svelte: the i18n keys it reads ("…" ends a key built at run time). */
  texts?: { via: 'labels' | 'i18n'; keys: string[] };
}

export class ApiError extends Error {}

/** A node of the syntax tree, loosely typed: only the shapes this file reads matter. */
type N = { type: string; start: number; end: number; [key: string]: any };
type Parse = (code: string, options: Record<string, unknown>) => { program: { body: N[] } };

let parse: Parse | null = null;

/** Loads the parser once; `readApi` needs it. */
export async function loadApiParser(): Promise<void> {
  if (parse) return;
  const name = '@babel/parser';
  try {
    parse = ((await import(name)) as { parse: Parse }).parse;
  } catch {
    throw new ApiError('Reading the API of the components needs @babel/parser: run this command in packages/create-bodyshell after "npm install".');
  }
}

function parseCode(code: string, file: string, jsx: boolean): N[] {
  if (!parse) throw new ApiError('loadApiParser() must run before an API is read');
  try {
    return parse(code, { sourceType: 'module', plugins: jsx ? ['typescript', 'jsx'] : ['typescript'], allowAwaitOutsideFunction: true }).program.body;
  } catch (e) {
    throw new ApiError(`${file}: cannot read it (${(e as Error).message})`);
  }
}

// ---------------------------------------------------------------- reading the tree

interface Variants {
  values: Map<string, string[]>;
  defaults: Map<string, string>;
}

interface Ctx {
  code: string;
  /** Type aliases and interfaces declared in the file. */
  types: Map<string, N>;
  /** cva() calls by the constant that holds them: their variants and defaults. */
  variants: Map<string, Variants>;
  /** Imported names and the module each comes from. */
  imports: Map<string, string>;
  /** The keys of every `labels` property met. */
  labels: string[];
}

/** A node's text, on one line. */
function text(ctx: Ctx, node: N): string {
  return ctx.code.slice(node.start, node.end).replace(/\s+/g, ' ').trim();
}

function keyName(key: N | undefined): string {
  if (!key) return '';
  if (key.type === 'Identifier') return key.name as string;
  if (key.type === 'StringLiteral') return key.value as string;
  if (key.type === 'NumericLiteral') return String(key.value);
  return '';
}

/** "Props", "React.ComponentProps", "DialogPrimitive.Popup.Props". */
function entityName(node: N | undefined): string {
  if (!node) return '';
  if (node.type === 'Identifier') return node.name as string;
  if (node.type === 'TSQualifiedName') return `${entityName(node.left)}.${entityName(node.right)}`;
  if (node.type === 'MemberExpression') return `${entityName(node.object)}.${entityName(node.property)}`;
  return '';
}

/** The type arguments of a reference, a heritage clause or a call. */
function typeArgs(node: N): N[] {
  return (node.typeArguments ?? node.typeParameters)?.params ?? [];
}

/** The /** comment *\/ (or the // lines) just above a node, on one line. */
function docOf(node: N | undefined): string | undefined {
  const comments: { type: string; value: string }[] = node?.leadingComments ?? [];
  const last = comments[comments.length - 1];
  if (!last) return undefined;
  let body: string;
  if (last.type === 'CommentBlock') {
    if (!last.value.startsWith('*')) return undefined;
    body = last.value.replace(/^\*/, '').replace(/^\s*\* ?/gm, '');
  } else {
    const run: string[] = [];
    for (let i = comments.length - 1; i >= 0 && comments[i]!.type === 'CommentLine'; i--) run.unshift(comments[i]!.value);
    body = run.join(' ');
  }
  return body.replace(/\s+/g, ' ').trim() || undefined;
}

function collect(body: N[], code: string): Ctx {
  const ctx: Ctx = { code, types: new Map(), variants: new Map(), imports: new Map(), labels: [] };
  for (const raw of body) {
    if (raw.type === 'ImportDeclaration') {
      for (const s of raw.specifiers as N[]) ctx.imports.set(s.local.name, raw.source.value);
      continue;
    }
    const st: N | undefined = raw.type.startsWith('Export') ? raw.declaration : raw;
    if (!st) continue;
    if (st.type === 'TSTypeAliasDeclaration' || st.type === 'TSInterfaceDeclaration') ctx.types.set(st.id.name, st);
    if (st.type !== 'VariableDeclaration') continue;
    for (const d of st.declarations as N[]) {
      if (d.id?.type === 'Identifier' && d.init?.type === 'CallExpression' && entityName(d.init.callee) === 'cva') {
        ctx.variants.set(d.id.name, cvaVariants(d.init, ctx));
      }
    }
  }
  return ctx;
}

/** cva(base, { variants: { size: { sm, lg } }, defaultVariants: { size: "sm" } }). */
function cvaVariants(call: N, ctx: Ctx): Variants {
  const out: Variants = { values: new Map(), defaults: new Map() };
  const config: N | undefined = call.arguments[1];
  if (config?.type !== 'ObjectExpression') return out;
  for (const p of config.properties as N[]) {
    const key = keyName(p.key);
    if (p.value?.type !== 'ObjectExpression') continue;
    for (const v of p.value.properties as N[]) {
      if (key === 'variants' && v.value?.type === 'ObjectExpression') {
        out.values.set(keyName(v.key), (v.value.properties as N[]).map((o) => keyName(o.key)).filter(Boolean));
      } else if (key === 'defaultVariants') out.defaults.set(keyName(v.key), text(ctx, v.value));
    }
  }
  return out;
}

/** The string literals of a type: "a" | "b" gives a, b. */
function literalKeys(node: N | undefined): string[] {
  if (!node) return [];
  if (node.type === 'TSLiteralType' && node.literal?.type === 'StringLiteral') return [node.literal.value as string];
  if (node.type === 'TSUnionType') return (node.types as N[]).flatMap(literalKeys);
  if (node.type === 'TSParenthesizedType') return literalKeys(node.typeAnnotation);
  return [];
}

function functionType(ctx: Ctx, params: N[], returns: N | undefined): string {
  const ret = returns?.typeAnnotation ?? returns;
  return `(${params.map((p) => text(ctx, p)).join(', ')}) => ${ret ? text(ctx, ret) : 'void'}`;
}

/** One property of an object type. */
function member(m: N, ctx: Ctx): ApiProp | null {
  if (m.type !== 'TSPropertySignature' && m.type !== 'TSMethodSignature') return null;
  const name = keyName(m.key);
  if (!name || m.computed) return null;
  const annotation: N | undefined = m.typeAnnotation?.typeAnnotation;
  const type =
    m.type === 'TSMethodSignature'
      ? functionType(ctx, m.params ?? m.parameters ?? [], m.returnType ?? m.typeAnnotation)
      : annotation
        ? text(ctx, annotation)
        : 'unknown';
  if (name === 'labels' && annotation) {
    for (const key of members(annotation, ctx).props.keys()) if (!ctx.labels.includes(key)) ctx.labels.push(key);
  }
  const prop: ApiProp = { name, type, required: !m.optional };
  const description = docOf(m);
  if (description) prop.description = description;
  return prop;
}

interface Members {
  props: Map<string, ApiProp>;
  inherits: string[];
}

/** The properties an object type gives, following the types declared in the file. */
function members(node: N | undefined, ctx: Ctx, seen: ReadonlySet<string> = new Set()): Members {
  const out: Members = { props: new Map(), inherits: [] };
  if (!node) return out;
  const merge = (m: Members) => {
    for (const [k, v] of m.props) if (!out.props.has(k)) out.props.set(k, v);
    for (const i of m.inherits) if (!out.inherits.includes(i)) out.inherits.push(i);
  };
  const own = (list: N[]) => {
    for (const m of list) {
      const p = member(m, ctx);
      if (p) out.props.set(p.name, p);
    }
  };

  switch (node.type) {
    case 'TSParenthesizedType':
      return members(node.typeAnnotation, ctx, seen);
    case 'TSTypeLiteral':
      own(node.members);
      return out;
    case 'TSIntersectionType':
      for (const t of node.types as N[]) merge(members(t, ctx, seen));
      return out;
    case 'TSUnionType': {
      // Alternative sets of properties (a close button with its label, or neither): each property
      // once, required only where every branch requires it.
      const branches = (node.types as N[]).map((t) => members(t, ctx, seen));
      if (branches.some((b) => b.inherits.length > 0 || b.props.size === 0)) {
        out.inherits.push(text(ctx, node));
        return out;
      }
      const names = [...new Set(branches.flatMap((b) => [...b.props.keys()]))];
      for (const k of names) {
        const found = branches.map((b) => b.props.get(k)).filter((p): p is ApiProp => p !== undefined);
        const types = [...new Set(found.map((p) => p.type))];
        const prop: ApiProp = {
          name: k,
          type: types.length === 2 && types.includes('true') && types.includes('false') ? 'boolean' : types.join(' | '),
          required: found.length === branches.length && found.every((p) => p.required),
        };
        const description = found.find((p) => p.description)?.description;
        if (description) prop.description = description;
        out.props.set(k, prop);
      }
      return out;
    }
    case 'TSTypeReference':
      return reference(entityName(node.typeName), typeArgs(node), text(ctx, node), ctx, seen);
    default:
      out.inherits.push(text(ctx, node));
      return out;
  }
}

/** A named type: one of the file's, a utility type over one, cva's VariantProps, or a type from elsewhere. */
function reference(name: string, args: N[], written: string, ctx: Ctx, seen: ReadonlySet<string>): Members {
  const out: Members = { props: new Map(), inherits: [] };
  if (name === 'VariantProps' && args[0]?.type === 'TSTypeQuery') {
    const v = ctx.variants.get(entityName(args[0].exprName));
    if (v) {
      for (const [k, values] of v.values) {
        const prop: ApiProp = { name: k, type: values.map((x) => JSON.stringify(x)).join(' | '), required: false };
        const def = v.defaults.get(k);
        if (def !== undefined) prop.default = def;
        out.props.set(k, prop);
      }
      return out;
    }
  }
  if ((name === 'Readonly' || name === 'Partial' || name === 'Required') && args[0]) {
    const inner = members(args[0], ctx, seen);
    if (name !== 'Readonly') for (const p of inner.props.values()) p.required = name === 'Required';
    return inner;
  }
  if ((name === 'Omit' || name === 'Pick') && args[0] && args[1]) {
    const keys = literalKeys(args[1]);
    const inner = members(args[0], ctx, seen);
    if (inner.inherits.length === 0) {
      for (const k of [...inner.props.keys()]) if ((name === 'Omit') === keys.includes(k)) inner.props.delete(k);
      return inner;
    }
    if (name === 'Pick') {
      // Some properties of a type from elsewhere: each by name, typed by that type.
      const base = text(ctx, args[0]);
      for (const k of keys) out.props.set(k, { name: k, type: `${base}["${k}"]`, required: false });
      return out;
    }
    out.inherits.push(written);
    return out;
  }
  const local = ctx.types.get(name);
  if (local && !seen.has(name)) {
    const next = new Set(seen).add(name);
    if (local.type === 'TSTypeAliasDeclaration') return members(local.typeAnnotation, ctx, next);
    // An interface: its own properties first, then those of the types it extends.
    for (const m of local.body.body as N[]) {
      const p = member(m, ctx);
      if (p) out.props.set(p.name, p);
    }
    for (const h of (local.extends ?? []) as N[]) {
      const m = reference(entityName(h.expression), typeArgs(h), text(ctx, h), ctx, next);
      for (const [k, v] of m.props) if (!out.props.has(k)) out.props.set(k, v);
      for (const i of m.inherits) if (!out.inherits.includes(i)) out.inherits.push(i);
    }
    return out;
  }
  out.inherits.push(written);
  return out;
}

/** The same property with its keys in a fixed order, so that the published JSON never shifts. */
function tidy(p: ApiProp): ApiProp {
  const out: ApiProp = { name: p.name, type: p.type, required: p.required };
  if (p.default !== undefined) out.default = p.default;
  if (p.description) out.description = p.description;
  if (p.model) out.model = p.model;
  return out;
}

/** An inherited type, with the package its first imported name comes from. */
function inheritOf(type: string, ctx: Ctx): ApiInherit {
  for (const m of type.matchAll(/[A-Za-z_$][\w$]*/g)) {
    const from = ctx.imports.get(m[0]);
    if (from) return { type, from };
  }
  return { type };
}

/** A type the file declares, as a page shows it: its fields, or what it is. */
function apiType(name: string, local: string, decl: N, statement: N, ctx: Ctx): ApiType {
  const out: ApiType = { name };
  const description = docOf(statement) ?? docOf(decl);
  if (description) out.description = description;
  const m = decl.type === 'TSInterfaceDeclaration' ? reference(local, [], local, ctx, new Set()) : members(decl.typeAnnotation, ctx);
  if (m.props.size) out.fields = [...m.props.values()].map(tidy);
  else out.type = decl.type === 'TSTypeAliasDeclaration' ? text(ctx, decl.typeAnnotation) : local;
  return out;
}

/** The types a file exports: `export interface X`, `export type X`, or `export { type X }`. */
function exportedTypes(body: N[], ctx: Ctx): ApiType[] {
  const statements = new Map<string, N>();
  for (const st of body) {
    const d: N | undefined = st.type === 'ExportNamedDeclaration' ? st.declaration : st;
    if (d && (d.type === 'TSTypeAliasDeclaration' || d.type === 'TSInterfaceDeclaration')) statements.set(d.id.name, st);
  }
  const out: ApiType[] = [];
  for (const st of body) {
    if (st.type !== 'ExportNamedDeclaration') continue;
    const d: N | undefined = st.declaration;
    if (d && (d.type === 'TSTypeAliasDeclaration' || d.type === 'TSInterfaceDeclaration')) out.push(apiType(d.id.name, d.id.name, d, st, ctx));
    for (const s of (st.specifiers ?? []) as N[]) {
      const local = keyName(s.local);
      const decl = ctx.types.get(local);
      if (s.type === 'ExportSpecifier' && decl) out.push(apiType(keyName(s.exported), local, decl, statements.get(local) ?? decl, ctx));
    }
  }
  return out;
}

// ---------------------------------------------------------------- React

/** The function of a component declared as `const X = …`: an arrow, a function, or one wrapped in forwardRef() or memo(). */
function componentFunction(init: N | undefined): N | null {
  if (!init) return null;
  if (init.type === 'ArrowFunctionExpression' || init.type === 'FunctionExpression') return init;
  if (init.type === 'CallExpression') return componentFunction(init.arguments?.[0]);
  return null;
}

function reactPart(name: string, fn: N, ctx: Ctx): ApiPart {
  const param: N | undefined = fn.params?.[0];
  const pattern: N | undefined = param?.type === 'AssignmentPattern' ? param.left : param;
  const m = members(pattern?.typeAnnotation?.typeAnnotation, ctx);
  // Defaults written in the destructuring: { size = "default" }.
  if (pattern?.type === 'ObjectPattern') {
    for (const p of pattern.properties as N[]) {
      if (p.type !== 'ObjectProperty' || p.value?.type !== 'AssignmentPattern') continue;
      const key = keyName(p.key);
      const value = text(ctx, p.value.right);
      const found = m.props.get(key);
      if (found) {
        found.default = value;
        found.required = false;
      } else {
        // A property of an inherited type, given a default here.
        const type = m.inherits.length === 1 ? `${m.inherits[0]}["${key}"]` : 'unknown';
        m.props.set(key, { name: key, type, required: false, default: value });
      }
    }
  }
  const part: ApiPart = { name, props: [...m.props.values()].map(tidy), inherits: m.inherits.map((t) => inheritOf(t, ctx)) };
  const params = (fn.typeParameters?.params ?? []) as N[];
  if (params.length) part.generic = params.map((t) => text(ctx, t)).join(', ');
  return part;
}

function reactApi(file: string, code: string): ComponentApi {
  const body = parseCode(code, file, !file.endsWith('.ts'));
  const ctx = collect(body, code);
  // The values the file exports, by local name (types are read apart).
  const exported = new Map<string, string>();
  for (const st of body) {
    if (st.type === 'ExportDefaultDeclaration' && st.declaration?.type === 'FunctionDeclaration' && st.declaration.id) {
      exported.set(st.declaration.id.name, st.declaration.id.name);
    }
    if (st.type !== 'ExportNamedDeclaration') continue;
    const d: N | undefined = st.declaration;
    if (d?.type === 'FunctionDeclaration' && d.id) exported.set(d.id.name, d.id.name);
    if (d?.type === 'VariableDeclaration') for (const v of d.declarations as N[]) if (v.id?.type === 'Identifier') exported.set(v.id.name, v.id.name);
    for (const s of (st.specifiers ?? []) as N[]) {
      if (s.type !== 'ExportSpecifier') continue;
      const local = keyName(s.local);
      if (s.exportKind !== 'type' && st.exportKind !== 'type' && !ctx.types.has(local)) exported.set(local, keyName(s.exported));
    }
  }
  // Components in the order the file declares them, which puts the main one first.
  const parts: ApiPart[] = [];
  for (const raw of body) {
    const st: N | undefined = raw.type.startsWith('Export') ? raw.declaration : raw;
    if (!st) continue;
    const found: [string, N][] = [];
    if (st.type === 'FunctionDeclaration' && st.id) found.push([st.id.name, st]);
    if (st.type === 'VariableDeclaration') {
      for (const d of st.declarations as N[]) {
        const fn = componentFunction(d.init);
        if (d.id?.type === 'Identifier' && fn) found.push([d.id.name, fn]);
      }
    }
    for (const [local, fn] of found) {
      const name = exported.get(local);
      if (name && /^[A-Z]/.test(name)) parts.push(reactPart(name, fn, ctx));
    }
  }
  // The label keys come from the components' props only, read before the exported types.
  const labels = [...ctx.labels];
  const types = exportedTypes(body, ctx);
  const api: ComponentApi = { parts };
  if (types.length) api.types = types;
  if (labels.length) api.texts = { via: 'labels', keys: labels };
  return api;
}

// ---------------------------------------------------------------- Vue

const MACRO = /^(defineProps|withDefaults|defineEmits|defineModel|defineSlots)$/;

/** The text of a default as a template reads it: `() => []` gives `[]`. */
function defaultText(node: N, ctx: Ctx): string {
  if (node.type === 'ObjectMethod') return 'function';
  const value: N = node.value;
  if (value?.type === 'ArrowFunctionExpression' && value.body?.type !== 'BlockStatement') return text(ctx, value.body);
  return text(ctx, value);
}

function pascal(file: string): string {
  return (file.split('/').pop() ?? file).replace(/\.[^.]+$/, '');
}

/** The <slot> elements of a template: name, bound properties, and the comment just above. */
function templateSlots(template: string): ApiSlot[] {
  const slots = new Map<string, { names: string[]; description?: string }>();
  const re = /(?:<!--((?:(?!-->)[\s\S])*)-->\s*)?<slot\b((?:[^>"']|"[^"]*"|'[^']*')*?)\/?>/g;
  for (const m of template.matchAll(re)) {
    const attrs = m[2] ?? '';
    // A name bound to an expression stands for a family of slots: `cell-<column.key>`.
    const bound = /(?:^|\s)(?::|v-bind:)name="([^"]+)"/.exec(attrs)?.[1];
    const pattern = bound && (/^`.*`$/.test(bound) ? bound.slice(1, -1).replace(/\$\{([^}]+)\}/g, '<$1>') : `<${bound}>`);
    const name = /(?:^|\s)name="([^"]+)"/.exec(attrs)?.[1] ?? pattern ?? 'default';
    const names = [...attrs.matchAll(/(?:^|\s)(?::|v-bind:)([\w-]+)=/g)].map((a) => a[1]!).filter((a) => a !== 'name');
    for (const spread of attrs.matchAll(/(?:^|\s)v-bind="([^"]+)"/g)) names.push(`...${spread[1]}`);
    const slot = slots.get(name) ?? { names: [] };
    for (const n of names) if (!slot.names.includes(n)) slot.names.push(n);
    const description = m[1]?.replace(/\s+/g, ' ').trim();
    if (description && !slot.description) slot.description = description;
    slots.set(name, slot);
  }
  return [...slots].map(([name, s]) => {
    const slot: ApiSlot = { name, props: s.names.join(', ') };
    if (s.description) slot.description = s.description;
    return slot;
  });
}

/** The vue-i18n keys a file reads: exact ones, or a prefix ending with "…" for a key built at run time. */
function i18nKeys(code: string): string[] {
  if (!/\buseI18n\s*\(|\$t\(/.test(code)) return [];
  const keys = new Set<string>();
  for (const m of code.matchAll(/\bt\(\s*(['"`])([\w.-]*)(\$\{)?/g)) {
    const key = m[2]!;
    if (!key) continue;
    keys.add(m[3] ? `${key.slice(0, key.lastIndexOf('.') + 1)}…` : key);
  }
  return [...keys].sort();
}

function vueApi(file: string, code: string): ComponentApi {
  const scripts = [...code.matchAll(/<script\b((?:[^>"']|"[^"]*"|'[^']*')*)>([\s\S]*?)<\/script>/g)];
  let template = code;
  for (const s of scripts) template = template.replace(s[0], '');
  // The blocks read as one module, the plain one (exported types) before <script setup>.
  const ordered = [...scripts].sort((a, b) => Number(/\bsetup\b/.test(a[1]!)) - Number(/\bsetup\b/.test(b[1]!)));
  const script = ordered.map((s) => s[2]!).join('\n');
  const body = parseCode(script, file, scripts.some((s) => /lang=["']tsx["']/.test(s[1]!)));
  const ctx = collect(body, script);

  const calls: { call: N; statement: N; pattern?: N }[] = [];
  for (const st of body) {
    if (st.type === 'ExpressionStatement' && st.expression?.type === 'CallExpression') calls.push({ call: st.expression, statement: st });
    if (st.type === 'VariableDeclaration') {
      for (const d of st.declarations as N[]) if (d.init?.type === 'CallExpression') calls.push({ call: d.init, statement: st, pattern: d.id });
    }
  }

  let props: Members = { props: new Map(), inherits: [] };
  const defaults = new Map<string, string>();
  const models: ApiProp[] = [];
  const events: ApiEvent[] = [];
  const modelEvents: ApiEvent[] = [];
  let declaredSlots: ApiSlot[] = [];
  for (const { call, statement, pattern } of calls) {
    const macro = entityName(call.callee);
    if (!MACRO.test(macro)) continue;
    if (macro === 'withDefaults' || macro === 'defineProps') {
      const define: N | undefined = macro === 'withDefaults' ? call.arguments[0] : call;
      if (define?.type === 'CallExpression') props = members(typeArgs(define)[0], ctx);
      const given: N | undefined = macro === 'withDefaults' ? call.arguments[1] : undefined;
      if (given?.type === 'ObjectExpression') for (const p of given.properties as N[]) defaults.set(keyName(p.key), defaultText(p, ctx));
      // Defaults written in a destructuring: const { size = 'md' } = defineProps<…>().
      if (pattern?.type === 'ObjectPattern') {
        for (const p of pattern.properties as N[]) {
          if (p.type === 'ObjectProperty' && p.value?.type === 'AssignmentPattern') defaults.set(keyName(p.key), text(ctx, p.value.right));
        }
      }
    } else if (macro === 'defineModel') {
      const args = call.arguments as N[];
      const named = args[0]?.type === 'StringLiteral' ? (args[0].value as string) : undefined;
      const options = args.find((a) => a.type === 'ObjectExpression');
      const type = typeArgs(call)[0];
      const name = named ?? 'modelValue';
      const prop: ApiProp = { name, type: type ? text(ctx, type) : 'unknown', required: false, model: named ? `v-model:${named}` : 'v-model' };
      for (const o of (options?.properties ?? []) as N[]) {
        const key = keyName(o.key);
        if (key === 'required' && o.value?.type === 'BooleanLiteral') prop.required = o.value.value as boolean;
        if (key === 'default') prop.default = defaultText(o, ctx);
      }
      const description = docOf(statement);
      if (description) prop.description = description;
      models.push(prop);
      modelEvents.push({ name: `update:${name}`, payload: `value: ${prop.type}` });
    } else if (macro === 'defineEmits') {
      for (const m of (typeArgs(call)[0]?.members ?? []) as N[]) {
        let name = '';
        let payload = '';
        if (m.type === 'TSPropertySignature') {
          name = keyName(m.key);
          const tuple: N | undefined = m.typeAnnotation?.typeAnnotation;
          payload = tuple?.type === 'TSTupleType' ? (tuple.elementTypes as N[]).map((e) => text(ctx, e)).join(', ') : tuple ? text(ctx, tuple) : '';
        } else if (m.type === 'TSCallSignatureDeclaration') {
          const params = (m.params ?? m.parameters ?? []) as N[];
          name = literalKeys(params[0]?.typeAnnotation?.typeAnnotation)[0] ?? '';
          payload = params.slice(1).map((p) => text(ctx, p)).join(', ');
        }
        if (!name) continue;
        const event: ApiEvent = { name, payload };
        const description = docOf(m);
        if (description) event.description = description;
        events.push(event);
      }
    } else if (macro === 'defineSlots') {
      declaredSlots = ((typeArgs(call)[0]?.members ?? []) as N[]).flatMap((m) => {
        const name = keyName(m.key);
        if (!name) return [];
        const params = (m.params ?? m.parameters ?? m.typeAnnotation?.typeAnnotation?.params ?? []) as N[];
        const first: N | undefined = params[0]?.typeAnnotation?.typeAnnotation;
        const slot: ApiSlot = { name, props: first ? text(ctx, first) : '' };
        const description = docOf(m);
        if (description) slot.description = description;
        return [slot];
      });
    }
  }
  // Events in the order written: the declared ones, then the v-model updates not declared already.
  const allEvents = [...events, ...modelEvents.filter((u) => !events.some((e) => e.name === u.name))];

  for (const [k, v] of defaults) {
    const p = props.props.get(k);
    if (p) {
      p.default = v;
      p.required = false;
    }
  }
  const slots = templateSlots(template);
  // defineSlots types a slot better than the template; the template may still hold its comment.
  for (const s of declaredSlots) {
    const i = slots.findIndex((t) => t.name === s.name);
    if (i < 0) {
      slots.push(s);
      continue;
    }
    const description = s.description ?? slots[i]!.description;
    slots[i] = { name: s.name, props: s.props || slots[i]!.props, ...(description ? { description } : {}) };
  }

  const part: ApiPart = { name: pascal(file), props: [...props.props.values(), ...models].map(tidy), inherits: props.inherits.map((t) => inheritOf(t, ctx)) };
  const generic = scripts.map((s) => /\bgeneric="([^"]*)"/.exec(s[1]!)?.[1]).find(Boolean);
  if (generic) part.generic = generic.replace(/\s+/g, ' ').trim();
  const api: ComponentApi = { parts: [part] };
  const types = exportedTypes(body, ctx);
  if (types.length) api.types = types;
  if (allEvents.length) api.events = allEvents;
  if (slots.length) api.slots = slots;
  const keys = i18nKeys(code);
  if (keys.length) api.texts = { via: 'i18n', keys };
  return api;
}

// ---------------------------------------------------------------- Svelte

/** Whether a <script> block of a .svelte file is its module block (exported types and values). */
function isModuleScript(attrs: string): boolean {
  return /(?:^|\s)module(?:\s|=|$)|context=["']module["']/.test(attrs);
}

/** The keys a Svelte file reads with the t() of an i18n module: exact ones, or a prefix ending with "…". */
function svelteI18nKeys(code: string, ctx: Ctx): string[] {
  if (!/i18n/.test(ctx.imports.get('t') ?? '')) return [];
  const keys = new Set<string>();
  for (const m of code.matchAll(/\bt\(\s*(['"`])([\w.-]*)(\$\{)?/g)) {
    const key = m[2]!;
    if (!key) continue;
    keys.add(m[3] ? `${key.slice(0, key.lastIndexOf('.') + 1)}…` : key);
  }
  return [...keys].sort();
}

function svelteApi(file: string, code: string): ComponentApi {
  const scripts = [...code.matchAll(/<script\b((?:[^>"']|"[^"]*"|'[^']*')*)>([\s\S]*?)<\/script>/g)];
  // The blocks read as one module, the module block (exported types) before the instance one.
  const ordered = [...scripts].sort((a, b) => Number(!isModuleScript(a[1]!)) - Number(!isModuleScript(b[1]!)));
  const script = ordered.map((s) => s[2]!).join('\n');
  const body = parseCode(script, file, false);
  const ctx = collect(body, script);

  // let { size = 'md', open = $bindable(false), ...rest }: Props = $props()
  let props: Members = { props: new Map(), inherits: [] };
  for (const st of body) {
    if (st.type !== 'VariableDeclaration') continue;
    for (const d of st.declarations as N[]) {
      if (d.init?.type !== 'CallExpression' || entityName(d.init.callee) !== '$props') continue;
      const pattern: N | undefined = d.id;
      props = members(pattern?.typeAnnotation?.typeAnnotation, ctx);
      if (pattern?.type !== 'ObjectPattern') continue;
      for (const p of pattern.properties as N[]) {
        if (p.type !== 'ObjectProperty') continue;
        const key = keyName(p.key);
        const found = props.props.get(key);
        if (!found) continue;
        let value: N | undefined = p.value?.type === 'AssignmentPattern' ? p.value.right : undefined;
        // A bindable prop: bind:open, with the default given to $bindable().
        if (value?.type === 'CallExpression' && entityName(value.callee) === '$bindable') {
          found.model = `bind:${key}`;
          value = value.arguments?.[0];
        }
        if (value) {
          found.default = text(ctx, value);
          found.required = false;
        }
      }
    }
  }

  const part: ApiPart = { name: pascal(file), props: [...props.props.values()].map(tidy), inherits: props.inherits.map((t) => inheritOf(t, ctx)) };
  const generic = scripts.map((s) => /\bgenerics="([^"]*)"/.exec(s[1]!)?.[1]).find(Boolean);
  if (generic) part.generic = generic.replace(/\s+/g, ' ').trim();
  const api: ComponentApi = { parts: [part] };
  const types = exportedTypes(body, ctx);
  if (types.length) api.types = types;
  const keys = svelteI18nKeys(code, ctx);
  if (keys.length) api.texts = { via: 'i18n', keys };
  return api;
}

// ---------------------------------------------------------------- entry points

/** The API of a component file (.tsx, .ts, .vue or .svelte). */
export function readApi(file: string, code: string): ComponentApi {
  if (file.endsWith('.vue')) return vueApi(file, code);
  if (file.endsWith('.svelte')) return svelteApi(file, code);
  if (/\.[jt]sx?$/.test(file)) return reactApi(file, code);
  return { parts: [] };
}

export interface PageInfo {
  title: string;
  /** The whole comment that opens the component's file. */
  description: string;
  /** The list under the description: module, install, import… in Markdown. */
  facts: string[];
  api: ComponentApi;
  /** Where the texts come from, said after their keys. */
  textsNote?: string;
  /** What reads the i18n keys, as the page names it: "vue-i18n" (the default) or "message". */
  i18n?: string;
  /** Examples taken from the gallery: the code, the language of its fence, and where it comes from. */
  examples?: { code: string; lang: string; source: string }[];
}

const MAX_TYPE = 90;

/** A Markdown table cell: one line, pipes escaped. */
function cell(s: string): string {
  return s.replace(/\s+/g, ' ').trim().replace(/\|/g, '\\|');
}

function code(s: string): string {
  const one = s.replace(/\s+/g, ' ').trim();
  return one.includes('`') ? `\`\` ${one} \`\`` : `\`${one}\``;
}

function typeCell(type: string): string {
  return cell(code(type.length > MAX_TYPE ? `${type.slice(0, MAX_TYPE - 1)}…` : type));
}

/** The Markdown page of a component: what it is, how to get it, then its API part by part. */
export function apiPage(p: PageInfo): string {
  const lines = [`# ${p.title}`, '', p.description, ''];
  for (const f of p.facts) lines.push(`- ${f}`);
  if (p.facts.length) lines.push('');
  for (const [i, e] of (p.examples ?? []).entries()) {
    const fence = e.code.includes('```') ? '````' : '```';
    lines.push(i === 0 ? '## Example' : `## Example ${i + 1}`, '', `${fence}${e.lang}`, e.code, fence, '', e.source, '');
  }
  for (const part of p.api.parts) {
    lines.push(`## ${part.name}`, '');
    if (part.generic) lines.push(`Generic over ${code(part.generic)}.`, '');
    if (part.props.length) {
      lines.push('| Prop | Type | Default | Description |', '| --- | --- | --- | --- |');
      for (const prop of part.props) {
        const name = prop.model ? `${code(prop.name)} (${code(prop.model)})` : code(prop.name);
        const def = prop.required ? 'required' : prop.default !== undefined ? cell(code(prop.default)) : '';
        lines.push(`| ${cell(name)} | ${typeCell(prop.type)} | ${def} | ${cell(prop.description ?? '')} |`);
      }
      lines.push('');
    }
    const inherited = part.inherits.map((i) => (i.from ? `${code(i.type)} (from ${code(i.from)})` : code(i.type)));
    if (inherited.length) lines.push(`${part.props.length ? 'It also takes' : 'It takes'} the props of ${inherited.join(', ')}.`, '');
    else if (!part.props.length) lines.push('No props.', '');
  }
  if (p.api.events?.length) {
    lines.push('## Events', '', '| Event | Payload | Description |', '| --- | --- | --- |');
    for (const e of p.api.events) lines.push(`| ${cell(code(e.name))} | ${e.payload ? typeCell(e.payload) : ''} | ${cell(e.description ?? '')} |`);
    lines.push('');
  }
  if (p.api.slots?.length) {
    lines.push('## Slots', '', '| Slot | Props | Description |', '| --- | --- | --- |');
    for (const s of p.api.slots) lines.push(`| ${cell(code(s.name))} | ${s.props ? typeCell(s.props) : ''} | ${cell(s.description ?? '')} |`);
    lines.push('');
  }
  if (p.api.types?.length) {
    lines.push('## Types', '', 'The same file exports them.', '');
    for (const t of p.api.types) {
      lines.push(`### ${t.name}`, '');
      if (t.description) lines.push(t.description, '');
      if (t.fields) {
        lines.push('| Field | Type | Description |', '| --- | --- | --- |');
        for (const f of t.fields) lines.push(`| ${cell(code(f.required ? f.name : `${f.name}?`))} | ${typeCell(f.type)} | ${cell(f.description ?? '')} |`);
        lines.push('');
      } else if (t.type) lines.push(code(t.type), '');
    }
  }
  if (p.api.texts?.keys.length) {
    const keys = p.api.texts.keys.map(code).join(', ');
    const lead = p.api.texts.via === 'labels' ? `Its \`labels\` property takes ${keys}.` : `It reads the ${p.i18n ?? 'vue-i18n'} keys ${keys}.`;
    lines.push('## Texts', '', p.textsNote ? `${lead} ${p.textsNote}` : lead, '');
  }
  return `${lines.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd()}\n`;
}

/** A line naming a part's props, the required ones first: what the registry item's `docs` says. */
export function propsSummary(part: ApiPart, max = 10): string {
  const names = [...part.props]
    .sort((a, b) => Number(b.required) - Number(a.required))
    .map((p) => `${p.model ?? p.name}${p.required ? '' : '?'}`);
  const shown = names.slice(0, max).join(', ');
  return names.length > max ? `${shown}, …` : shown;
}
