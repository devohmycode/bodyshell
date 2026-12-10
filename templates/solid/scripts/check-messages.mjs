// Checks the app's texts, in three ways:
//
// 1. en.ts and fr.ts give the same messages: the same keys, each one a text in both or a function in both, none
//    empty (the compiler checks their types too).
// 2. Every message is used, and every message the code reads exists. Code reads a message as `t().section.key`;
//    reading a whole section (`t().ui.dialog`, passed to a component) or a computed key (`t().modes[mode]`)
//    counts every message under it as used. The `ui` section holds what the components say: a project may keep a
//    component it does not show yet, so its messages need not be used.
// 3. No interface text is written in the code: in src/ (outside src/i18n), a text with a letter in it may not stand
//    between JSX tags, in a `{"…"}` child, in an attribute that people read or hear (aria-label, title,
//    placeholder, alt, label…), nor in an object's `label`, `title`, `description`, `placeholder` or `text`. Names
//    that no language translates (an app's name, a person's, a path) live in constants and are put in with `{…}`.
//
// `npm run check:messages` and `npx create-bodyshell verify` run it.
// Usage: node scripts/check-messages.mjs [project folder]   (needs the project's node_modules)

import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { parse } from "@babel/parser";

const root = resolve(process.argv[2] ?? ".");
const MESSAGES = { en: "src/i18n/en.ts", fr: "src/i18n/fr.ts" };
/** Sections whose messages need not be used (see 2 above). */
const OPTIONAL_SECTIONS = ["ui"];
/** Attributes whose text people read or hear. */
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
  "hint",
  "label",
  "legend",
  "placeholder",
  "title",
  "trigger",
]);
/** Object keys whose value people read. */
const TEXT_KEYS = new Set(["label", "title", "description", "placeholder", "text", "hint"]);
const LETTER = /\p{L}/u;

let errors = 0;
const fail = (message) => {
  console.log(message);
  errors++;
};

function parseFile(file) {
  const source = readFileSync(join(root, file), "utf8");
  const plugins = file.endsWith(".tsx") ? ["typescript", "jsx"] : ["typescript"];
  return parse(source, { sourceType: "module", plugins, errorRecovery: false });
}

const keyName = (key) =>
  key.type === "Identifier" ? key.name : key.type === "StringLiteral" ? key.value : undefined;

/** The object literal that a file exports under `name`: `export const en = { … }`. */
function exportedObject(file, name) {
  for (const statement of parseFile(file).program.body) {
    const declaration =
      statement.type === "ExportNamedDeclaration" ? statement.declaration : undefined;
    if (declaration?.type !== "VariableDeclaration") continue;
    for (const each of declaration.declarations) {
      if (
        each.id.type === "Identifier" &&
        each.id.name === name &&
        each.init?.type === "ObjectExpression"
      ) {
        return each.init;
      }
    }
  }
  throw new Error(`${file}: no "export const ${name} = { … }"`);
}

/** Every message of a catalogue: its dotted key, and whether it is a function or a text. */
function flatten(file, object, prefix = "", out = new Map()) {
  for (const property of object.properties) {
    if (property.type !== "ObjectProperty") {
      fail(
        `${file}: write every message of "${prefix || "the catalogue"}" as a key and a value (no spread, no method)`,
      );
      continue;
    }
    const name = keyName(property.key);
    if (name === undefined) {
      fail(`${file}: a key of "${prefix}" is not a plain name`);
      continue;
    }
    const path = prefix ? `${prefix}.${name}` : name;
    const value = property.value;
    if (value.type === "ObjectExpression") flatten(file, value, path, out);
    else {
      const kind = /Function/.test(value.type) ? "function" : "text";
      if (value.type === "StringLiteral" && value.value.trim() === "")
        fail(`${file}: "${path}" is empty`);
      out.set(path, kind);
    }
  }
  return out;
}

const en = flatten(MESSAGES.en, exportedObject(MESSAGES.en, "en"));
const fr = flatten(MESSAGES.fr, exportedObject(MESSAGES.fr, "fr"));
for (const [key, kind] of en) {
  if (!fr.has(key)) fail(`${MESSAGES.fr}: "${key}" is missing`);
  else if (fr.get(key) !== kind)
    fail(`${MESSAGES.fr}: "${key}" is a ${fr.get(key)} in French, a ${kind} in English`);
}
for (const key of fr.keys())
  if (!en.has(key)) fail(`${MESSAGES.fr}: "${key}" is not in ${MESSAGES.en}`);

function walk(dir, out = []) {
  for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) {
      if (path !== "src/i18n") walk(path, out);
    } else if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith(".d.ts")) out.push(path);
  }
  return out;
}

/** Calls `visit(node, parents)` for every node under `node`. */
function traverse(node, visit, parents = []) {
  visit(node, parents);
  const next = [...parents, node];
  for (const [field, value] of Object.entries(node)) {
    if (
      field === "loc" ||
      field === "start" ||
      field === "end" ||
      field === "extra" ||
      field.endsWith("Comments")
    ) {
      continue;
    }
    if (Array.isArray(value)) {
      for (const child of value)
        if (child && typeof child.type === "string") traverse(child, visit, next);
    } else if (value && typeof value.type === "string") traverse(value, visit, next);
  }
}

/** The texts written in an expression: a string, a template's own words, both sides of a choice. */
function writtenTexts(node) {
  if (!node) return [];
  switch (node.type) {
    case "StringLiteral":
      return [node.value];
    case "TemplateLiteral":
      return node.quasis.map((quasi) => quasi.value.cooked ?? "");
    case "ConditionalExpression":
      return [...writtenTexts(node.consequent), ...writtenTexts(node.alternate)];
    case "LogicalExpression":
      return [...writtenTexts(node.left), ...writtenTexts(node.right)];
    case "BinaryExpression":
      return node.operator === "+" ? [...writtenTexts(node.left), ...writtenTexts(node.right)] : [];
    case "JSXExpressionContainer":
      return writtenTexts(node.expression);
    case "TSAsExpression":
    case "TSSatisfiesExpression":
    case "ParenthesizedExpression":
      return writtenTexts(node.expression);
    default:
      return [];
  }
}

const used = new Set();
const usedPrefixes = new Set();
const keys = [...en.keys()];
const isPrefix = (path) => keys.some((key) => key.startsWith(`${path}.`));
let written = 0;
let unknown = 0;

for (const file of walk("src")) {
  const where = (node) => `${file}:${node.loc?.start.line ?? "?"}`;
  const report = (node, text) => {
    fail(
      `${where(node)}: text written in the code, put it in the messages: "${text.trim().slice(0, 60)}"`,
    );
    written++;
  };
  traverse(parseFile(file), (node, parents) => {
    // Messages read: t().a.b, t().a[b].
    if (
      node.type === "CallExpression" &&
      node.callee.type === "Identifier" &&
      node.callee.name === "t" &&
      node.arguments.length === 0
    ) {
      const path = [];
      let child = node;
      for (let i = parents.length - 1; i >= 0; i--) {
        const parent = parents[i];
        if (parent.type !== "MemberExpression" || parent.object !== child) break;
        if (!parent.computed && parent.property.type === "Identifier")
          path.push(parent.property.name);
        else if (parent.computed && parent.property.type === "StringLiteral")
          path.push(parent.property.value);
        else break;
        child = parent;
      }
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
        fail(`${where(node)}: read a message or a section by its name, t().section.key`);
        unknown++;
      } else if (key === "" || (consumed < path.length && !en.has(key))) {
        fail(`${where(node)}: unknown message "${path.join(".")}"`);
        unknown++;
      } else if (en.has(key)) used.add(key);
      else usedPrefixes.add(key);
      return;
    }
    // Texts written in JSX.
    if (node.type === "JSXText") {
      if (LETTER.test(node.value)) report(node, node.value);
      return;
    }
    if (node.type === "JSXExpressionContainer" && parents.at(-1)?.type === "JSXElement") {
      for (const text of writtenTexts(node.expression)) if (LETTER.test(text)) report(node, text);
      return;
    }
    if (node.type === "JSXAttribute") {
      const name = node.name.type === "JSXIdentifier" ? node.name.name : undefined;
      if (name !== undefined && TEXT_ATTRIBUTES.has(name)) {
        for (const text of writtenTexts(node.value)) if (LETTER.test(text)) report(node, text);
      }
      return;
    }
    if (node.type === "ObjectProperty") {
      const name = keyName(node.key);
      if (name !== undefined && TEXT_KEYS.has(name)) {
        for (const text of writtenTexts(node.value)) if (LETTER.test(text)) report(node, text);
      }
    }
  });
}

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
