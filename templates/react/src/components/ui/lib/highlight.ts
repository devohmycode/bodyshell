// What the code block (`components/ui/code-block.tsx`) colours, pure: a
// small tokenizer that tells comments, strings, numbers, keywords and
// property names apart in the languages an assistant mostly writes. It is
// no parser: it reads one token after another and knows no grammar. A
// project that wants more plugs a highlighter in the code block's place.

export type TokenKind = "plain" | "comment" | "string" | "number" | "keyword" | "property";

export interface Token {
  readonly text: string;
  readonly kind: TokenKind;
}

const SCRIPT_WORDS =
  "as async await break case catch class const continue default delete do else enum export extends false finally for from function if implements import in instanceof interface let new null of private protected public readonly return static super switch this throw true try type typeof undefined var void while yield";
const SHELL_WORDS =
  "case cd do done echo elif else esac exit export fi for function if in local return set then unset until while";
const PYTHON_WORDS =
  "and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return True try while with yield";

interface Grammar {
  readonly words: ReadonlySet<string>;
  /** `//` and block comments, or `#` to the line's end. */
  readonly comments: "slash" | "hash" | "none";
}

const words = (list: string) => new Set(list.split(" "));

const SCRIPT: Grammar = { words: words(SCRIPT_WORDS), comments: "slash" };
const SHELL: Grammar = { words: words(SHELL_WORDS), comments: "hash" };
const PYTHON: Grammar = { words: words(PYTHON_WORDS), comments: "hash" };
const DATA: Grammar = { words: words("true false null"), comments: "none" };
const CONFIG: Grammar = { words: words("true false null yes no"), comments: "hash" };

const GRAMMARS: Readonly<Record<string, Grammar>> = {
  ts: SCRIPT,
  tsx: SCRIPT,
  typescript: SCRIPT,
  js: SCRIPT,
  jsx: SCRIPT,
  javascript: SCRIPT,
  css: { words: words(""), comments: "slash" },
  json: DATA,
  bash: SHELL,
  sh: SHELL,
  shell: SHELL,
  python: PYTHON,
  py: PYTHON,
  yaml: CONFIG,
  toml: CONFIG,
};

const STRING = String.raw`"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|` + "`(?:\\\\.|[^`\\\\])*`?";
const REST = String.raw`\b\d[\d_]*(?:\.\d+)?\b|[A-Za-z_$][\w$-]*|\s+|.`;

const PATTERNS = {
  slash: new RegExp(String.raw`\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|${STRING}|${REST}`, "g"),
  hash: new RegExp(String.raw`#[^\n]*|${STRING}|${REST}`, "g"),
  none: new RegExp(`${STRING}|${REST}`, "g"),
} as const;

function kindOf(text: string, grammar: Grammar, rest: string): TokenKind {
  const first = text[0] ?? "";
  if (grammar.comments === "slash" && (text.startsWith("//") || text.startsWith("/*"))) {
    return "comment";
  }
  if (grammar.comments === "hash" && first === "#") return "comment";
  if (first === '"' || first === "'" || first === "`") {
    // A quoted name before a colon is a key, as in JSON.
    return /^\s*:/.test(rest) && first === '"' ? "property" : "string";
  }
  if (/^\d/.test(text)) return "number";
  if (grammar.words.has(text)) return "keyword";
  if (/^[A-Za-z_$]/.test(text) && /^\s*:(?!:)/.test(rest) && grammar !== SCRIPT) return "property";
  return "plain";
}

/** The code's tokens, line by line; a language it does not know is left plain. */
export function tokenize(code: string, language: string): ReadonlyArray<ReadonlyArray<Token>> {
  const grammar = GRAMMARS[language.toLowerCase()];
  if (grammar === undefined) {
    return code.split("\n").map((line) => [{ text: line, kind: "plain" as const }]);
  }
  const lines: Token[][] = [[]];
  const pattern = new RegExp(PATTERNS[grammar.comments]);
  for (const match of code.matchAll(pattern)) {
    const text = match[0];
    const kind = kindOf(text, grammar, code.slice((match.index ?? 0) + text.length));
    // A token over several lines (a block comment, a template) is cut at each.
    const parts = text.split("\n");
    parts.forEach((part, index) => {
      if (index > 0) lines.push([]);
      if (part === "") return;
      const line = lines[lines.length - 1];
      const last = line?.[line.length - 1];
      if (line === undefined) return;
      if (last !== undefined && last.kind === kind && kind === "plain") {
        line[line.length - 1] = { text: last.text + part, kind };
      } else {
        line.push({ text: part, kind });
      }
    });
  }
  return lines;
}
