// Checks the app's texts, in three ways:
//
// 1. en.ts and fr.ts give the same messages: the same keys, each one a text in both or a function in both, none
//    empty (the compiler checks their types too).
// 2. Every message is used, and every message the code reads exists. Code and templates read a message as
//    `t().section.key`; reading a whole section (`t().ui.dialog`, passed to a component) or a computed key
//    (`t().modes[mode]`) counts every message under it as used. The `ui` section holds what the components say: a
//    project may keep a component it does not show yet, so its messages need not be used.
// 3. No interface text is written in the code: in src/ (outside src/i18n), a text with a letter in it may not stand
//    in a template between tags, in a `{{ "…" }}`, in an attribute that people read or hear (aria-label, title,
//    placeholder, alt, label…), bound or not, in a component's `host`, nor in an object's `label`, `title`,
//    `description`, `placeholder`, `text` or `hint`. Any text with a letter counts there, a generated id such as
//    `${id}-title` included: give such a value another key. Names that no language translates (an app's name, a
//    person's, a path) live in constants, which a component gives to its template as a field: `{{ name }}`.
//
// Templates are read as Angular reads them (@angular/compiler), inline (`template`) or beside the component
// (`templateUrl`); the code as TypeScript reads it. Both packages are the project's own.
//
// `npm run check:messages` and `npx create-bodyshell verify` run it.
// Usage: node scripts/check-messages.mjs [project folder]   (needs the project's node_modules)

import { readdirSync, readFileSync } from "node:fs";
import { join, posix, resolve } from "node:path";

import {
  Binary,
  Call,
  Conditional,
  ImplicitReceiver,
  Interpolation,
  KeyedRead,
  LiteralPrimitive,
  ParenthesizedExpression,
  parseTemplate,
  PropertyRead,
  SafeKeyedRead,
  SafePropertyRead,
  TemplateLiteral,
  TmplAstBoundAttribute,
  TmplAstBoundText,
  TmplAstText,
  TmplAstTextAttribute,
} from "@angular/compiler";
import ts from "typescript";

const root = resolve(process.argv[2] ?? ".");
const MESSAGES = { en: "src/i18n/en.ts", fr: "src/i18n/fr.ts" };
/** Sections whose messages need not be used (see 2 above). */
const OPTIONAL_SECTIONS = ["ui"];
/** Attributes and inputs whose text people read or hear. */
const TEXT_ATTRIBUTES = new Set([
  "alt",
  "aria-description",
  "aria-label",
  "aria-placeholder",
  "aria-roledescription",
  "aria-valuetext",
  "confirm",
  "description",
  "error",
  "heading",
  "hint",
  "label",
  "legend",
  "placeholder",
  "title",
  "trigger",
]);
/** Object keys whose value people read. */
const TEXT_KEYS = new Set(["label", "title", "description", "placeholder", "text", "hint"]);
/** What a template's tree holds beside its nodes: where they are in the file, and the tree's own bookkeeping. */
const SKIPPED_FIELDS = new Set([
  "sourceSpan",
  "startSourceSpan",
  "endSourceSpan",
  "keySpan",
  "valueSpan",
  "nameSpan",
  "span",
  "i18n",
  "source",
  "location",
]);
const LETTER = /\p{L}/u;

let errors = 0;
const fail = (message) => {
  console.log(message);
  errors++;
};

const read = (file) => readFileSync(join(root, file), "utf8");
const parse = (file) => ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true);

const keyName = (key) =>
  ts.isIdentifier(key) || ts.isStringLiteralLike(key) ? key.text : undefined;

/** The object literal that a file exports under `name`: `export const en = { … }`. */
function exportedObject(file, name) {
  for (const statement of parse(file).statements) {
    if (!ts.isVariableStatement(statement)) continue;
    for (const each of statement.declarationList.declarations) {
      if (ts.isIdentifier(each.name) && each.name.text === name && each.initializer !== undefined) {
        if (ts.isObjectLiteralExpression(each.initializer)) return each.initializer;
      }
    }
  }
  throw new Error(`${file}: no "export const ${name} = { … }"`);
}

/** Every message of a catalogue: its dotted key, and whether it is a function or a text. */
function flatten(file, object, prefix = "", out = new Map()) {
  for (const property of object.properties) {
    if (!ts.isPropertyAssignment(property)) {
      fail(`${file}: write every message of "${prefix || "the catalogue"}" as a key and a value (no spread, no method)`);
      continue;
    }
    const name = keyName(property.name);
    if (name === undefined) {
      fail(`${file}: a key of "${prefix}" is not a plain name`);
      continue;
    }
    const path = prefix ? `${prefix}.${name}` : name;
    const value = property.initializer;
    if (ts.isObjectLiteralExpression(value)) flatten(file, value, path, out);
    else {
      const kind = ts.isArrowFunction(value) || ts.isFunctionExpression(value) ? "function" : "text";
      if (ts.isStringLiteralLike(value) && value.text.trim() === "") fail(`${file}: "${path}" is empty`);
      out.set(path, kind);
    }
  }
  return out;
}

const en = flatten(MESSAGES.en, exportedObject(MESSAGES.en, "en"));
const fr = flatten(MESSAGES.fr, exportedObject(MESSAGES.fr, "fr"));
for (const [key, kind] of en) {
  if (!fr.has(key)) fail(`${MESSAGES.fr}: "${key}" is missing`);
  else if (fr.get(key) !== kind) fail(`${MESSAGES.fr}: "${key}" is a ${fr.get(key)} in French, a ${kind} in English`);
}
for (const key of fr.keys()) if (!en.has(key)) fail(`${MESSAGES.fr}: "${key}" is not in ${MESSAGES.en}`);

function walk(dir, out = []) {
  for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) {
      if (path !== "src/i18n") walk(path, out);
    } else if (entry.name.endsWith(".ts") && !entry.name.endsWith(".d.ts")) out.push(path);
  }
  return out;
}

const used = new Set();
const usedPrefixes = new Set();
const keys = [...en.keys()];
const isPrefix = (path) => keys.some((key) => key.startsWith(`${path}.`));
let written = 0;
let unknown = 0;

/** A message was read by its path (`["home", "intro"]`): it is used, or it does not exist. */
function readMessage(path, where) {
  // A key of a text may be followed by the text's own members (`.length`): keep the message's part.
  let key = "";
  for (const part of path) {
    const next = key ? `${key}.${part}` : part;
    if (!en.has(next) && !isPrefix(next)) break;
    key = next;
    if (en.has(key)) break;
  }
  const consumed = key === "" ? 0 : key.split(".").length;
  if (path.length === 0) {
    fail(`${where}: read a message or a section by its name, t().section.key`);
    unknown++;
  } else if (key === "" || (consumed < path.length && !en.has(key))) {
    fail(`${where}: unknown message "${path.join(".")}"`);
    unknown++;
  } else if (en.has(key)) used.add(key);
  else usedPrefixes.add(key);
}

function writtenText(where, text) {
  fail(`${where}: text written in the code, put it in the messages: "${text.trim().slice(0, 60)}"`);
  written++;
}

// --- TypeScript: the code of a file ---

/** The texts written in an expression: a string, a template's own words, both sides of a choice. */
function codeTexts(node) {
  if (node === undefined) return [];
  if (ts.isStringLiteralLike(node)) return [node.text];
  if (ts.isTemplateExpression(node)) {
    return [node.head.text, ...node.templateSpans.map((span) => span.literal.text)];
  }
  if (ts.isConditionalExpression(node)) return [...codeTexts(node.whenTrue), ...codeTexts(node.whenFalse)];
  if (ts.isBinaryExpression(node)) {
    const joins = [
      ts.SyntaxKind.PlusToken,
      ts.SyntaxKind.BarBarToken,
      ts.SyntaxKind.AmpersandAmpersandToken,
      ts.SyntaxKind.QuestionQuestionToken,
    ];
    return joins.includes(node.operatorToken.kind) ? [...codeTexts(node.left), ...codeTexts(node.right)] : [];
  }
  if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isSatisfiesExpression(node)) {
    return codeTexts(node.expression);
  }
  return [];
}

/** `t()`, or `this.t()` in a component that keeps the messages as a field. */
function isMessagesCall(node) {
  if (!ts.isCallExpression(node) || node.arguments.length !== 0) return false;
  const callee = node.expression;
  if (ts.isIdentifier(callee)) return callee.text === "t";
  return (
    ts.isPropertyAccessExpression(callee) &&
    callee.expression.kind === ts.SyntaxKind.ThisKeyword &&
    callee.name.text === "t"
  );
}

/** A component's templates and its `host`, found in its decorator. */
const templates = [];

function checkCode(file) {
  const source = parse(file);
  const where = (node) => `${file}:${source.getLineAndCharacterOfPosition(node.getStart()).line + 1}`;
  const lineOf = (node) => source.getLineAndCharacterOfPosition(node.getStart()).line;
  const visit = (node) => {
    if (isMessagesCall(node)) {
      const path = [];
      let child = node;
      for (let parent = node.parent; parent !== undefined; parent = parent.parent) {
        if (ts.isPropertyAccessExpression(parent) && parent.expression === child) path.push(parent.name.text);
        else if (
          ts.isElementAccessExpression(parent) &&
          parent.expression === child &&
          ts.isStringLiteralLike(parent.argumentExpression)
        ) {
          path.push(parent.argumentExpression.text);
        } else break;
        child = parent;
      }
      readMessage(path, where(node));
    }
    if (ts.isPropertyAssignment(node)) {
      const name = keyName(node.name);
      const inDecorator = ts.isObjectLiteralExpression(node.parent) && ts.isCallExpression(node.parent.parent) && ts.isDecorator(node.parent.parent.parent);
      if (inDecorator && name === "template") {
        if (ts.isStringLiteralLike(node.initializer)) {
          templates.push({ file, line: lineOf(node.initializer), text: node.initializer.text });
        } else fail(`${where(node)}: write the template as one text, without \${…}, so that its texts can be checked`);
      } else if (inDecorator && name === "templateUrl" && ts.isStringLiteralLike(node.initializer)) {
        const path = posix.join(posix.dirname(file), node.initializer.text);
        templates.push({ file: path, line: 0, text: read(path) });
      } else if (inDecorator && name === "host" && ts.isObjectLiteralExpression(node.initializer)) {
        // Its bindings are read as a template's: `<x [title]="…" aria-label="…">`.
        for (const binding of node.initializer.properties) {
          if (!ts.isPropertyAssignment(binding) || !ts.isStringLiteralLike(binding.initializer)) continue;
          const attribute = keyName(binding.name);
          if (attribute === undefined || !/^[[(]?[\w.-]+[\])]?$/.test(attribute)) continue;
          const value = binding.initializer.text.replaceAll("&", "&amp;").replaceAll('"', "&quot;");
          templates.push({ file, line: lineOf(binding), text: `<x ${attribute}="${value}"></x>` });
        }
      } else if (name !== undefined && TEXT_KEYS.has(name)) {
        for (const text of codeTexts(node.initializer)) if (LETTER.test(text)) writtenText(where(node), text);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
}

// --- Angular: a template ---

/** The texts written in a template's expression: a string, both sides of a choice or of a `+`. */
function templateTexts(node) {
  if (node instanceof LiteralPrimitive) return typeof node.value === "string" ? [node.value] : [];
  if (node instanceof TemplateLiteral) return node.elements.map((element) => element.text);
  if (node instanceof Conditional) return [...templateTexts(node.trueExp), ...templateTexts(node.falseExp)];
  if (node instanceof Binary) {
    return ["+", "||", "&&", "??"].includes(node.operation)
      ? [...templateTexts(node.left), ...templateTexts(node.right)]
      : [];
  }
  if (node instanceof ParenthesizedExpression) return templateTexts(node.expression);
  if (node instanceof Interpolation) return node.expressions.flatMap((each) => templateTexts(each));
  return [];
}

const isMessages = (node) =>
  node instanceof Call &&
  node.args.length === 0 &&
  node.receiver instanceof PropertyRead &&
  node.receiver.name === "t" &&
  node.receiver.receiver instanceof ImplicitReceiver;

function checkTemplate({ file, line, text }) {
  const parsed = parseTemplate(text, file, { preserveWhitespaces: false });
  for (const error of parsed.errors ?? []) fail(`${file}:${line + error.span.start.line + 1}: ${error.msg}`);
  const where = (node) => `${file}:${line + (node.sourceSpan?.start.line ?? 0) + 1}`;
  const seen = new WeakSet();
  /** Visits every node of the tree, a template's and an expression's alike, with the nodes it stands in. */
  const visit = (node, parents, at) => {
    if (node === null || typeof node !== "object" || seen.has(node)) return;
    seen.add(node);
    if (Array.isArray(node)) {
      for (const each of node) visit(each, parents, at);
      return;
    }
    const place = node.sourceSpan?.start?.line === undefined ? at : where(node);
    if (isMessages(node)) {
      const path = [];
      let child = node;
      for (let i = parents.length - 1; i >= 0; i--) {
        const parent = parents[i];
        const reads = parent instanceof PropertyRead || parent instanceof SafePropertyRead;
        const indexes = parent instanceof KeyedRead || parent instanceof SafeKeyedRead;
        if (reads && parent.receiver === child) path.push(parent.name);
        else if (
          indexes &&
          parent.receiver === child &&
          parent.key instanceof LiteralPrimitive &&
          typeof parent.key.value === "string"
        ) {
          path.push(parent.key.value);
        } else break;
        child = parent;
      }
      readMessage(path, place);
    }
    if (node instanceof TmplAstText) {
      if (LETTER.test(node.value)) writtenText(place, node.value);
    } else if (node instanceof TmplAstBoundText) {
      const interpolation = node.value.ast;
      const texts = interpolation instanceof Interpolation ? interpolation.strings : [];
      for (const each of [...texts, ...templateTexts(interpolation)]) {
        if (LETTER.test(each)) writtenText(place, each);
      }
    } else if (node instanceof TmplAstTextAttribute) {
      if (TEXT_ATTRIBUTES.has(node.name) && LETTER.test(node.value)) writtenText(place, node.value);
    } else if (node instanceof TmplAstBoundAttribute) {
      if (TEXT_ATTRIBUTES.has(node.name)) {
        for (const each of templateTexts(node.value.ast ?? node.value)) {
          if (LETTER.test(each)) writtenText(place, each);
        }
      }
    }
    const next = [...parents, node];
    for (const [field, value] of Object.entries(node)) {
      if (!SKIPPED_FIELDS.has(field)) visit(value, next, place);
    }
  };
  visit(parsed.nodes, [], `${file}:${line + 1}`);
}

for (const file of walk("src")) checkCode(file);
for (const template of templates) checkTemplate(template);

const unused = keys.filter(
  (key) =>
    !used.has(key) &&
    ![...usedPrefixes].some((prefix) => key.startsWith(`${prefix}.`)) &&
    !OPTIONAL_SECTIONS.some((section) => key.startsWith(`${section}.`)),
);
for (const key of unused) fail(`${MESSAGES.en}: message "${key}" is not used`);

console.log(
  `${en.size} messages in English and French, ${unknown} unknown, ${unused.length} unused, ${written} texts written in the code`,
);
process.exit(errors ? 1 : 0);
