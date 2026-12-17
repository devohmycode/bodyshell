// A thousand commands for the parity tests of the menus, the palette and the shortcuts (command-parity.spec.ts).
// Ten scopes of a hundred: nine panels of rows to select, then the workspace. In each scope the last twenty
// commands stand for those of the agents module: a project made without it must leave them out everywhere.
// Pure data, so that the page and the tests read the same list.

export const PANELS = 9;
export const ROWS = 3;
export const PER_SCOPE = 100;
/** The first command of each scope that belongs to the agents module. */
export const AGENTS_FROM = 80;

/** When a command can run, from the number of rows selected. */
export type Rule = "always" | "single" | "multiple" | "all" | "never";
const rules: readonly Rule[] = ["always", "single", "multiple", "all", "never"];

export interface CommandSpec {
  readonly id: string;
  readonly scope: string;
  readonly module: "core" | "agents";
  readonly group: string;
  readonly label: string;
  readonly keywords: string;
  readonly rule: Rule;
  readonly shortcut?: readonly string[];
}

const titles = ["Alpha", "Beta", "Gamma", "Delta", "Epsilon", "Zeta", "Eta", "Theta", "Iota"];
export const scopes = [...titles.map((_, index) => `panel-${index}`), "workspace"];
/** The name of a scope: its palette group and its menu. */
export const scopeTitle = (scope: string) => titles[scopes.indexOf(scope)] ?? "Workspace";

const verbs = [
  "Archive",
  "Bookmark",
  "Compress",
  "Duplicate",
  "Export",
  "Format",
  "Group",
  "Highlight",
  "Index",
  "Join",
];
const verbWords = ["store", "save", "zip", "clone", "send", "tidy", "bundle", "mark", "catalog", "merge"];
const things = ["the row", "a copy", "the link", "the notes", "the folder", "the summary", "the history", "the layout"];
const asks = ["summarize", "explain", "review", "translate", "draft"];
const asked = ["the row", "the notes", "the folder", "the history"];
const letters = "ABCDEFGHIJKLMNOPQRSTUVWXY";

/**
 * Every command, scope after scope. One in four has a shortcut: Alt+Shift and a letter in a panel, which answers
 * while a row of the panel has the focus, and Alt and a letter in the workspace, which answers anywhere.
 */
export function commandSpecs(): CommandSpec[] {
  return scopes.flatMap((scope) => {
    const title = scopeTitle(scope);
    return Array.from({ length: PER_SCOPE }, (_, k): CommandSpec => {
      const agents = k >= AGENTS_FROM;
      const n = k - AGENTS_FROM;
      const label = agents
        ? `Ask the agent to ${asks[n % asks.length]} ${asked[Math.floor(n / asks.length)]} in ${title}`
        : `${verbs[k % verbs.length]} ${things[Math.floor(k / verbs.length)]} in ${title}`;
      const letter = letters[k / 4];
      return {
        id: `${scope}:${k}`,
        scope,
        module: agents ? "agents" : "core",
        group: title,
        label,
        keywords: agents ? "assistant ai" : verbWords[k % verbs.length]!,
        rule: rules[k % rules.length]!,
        ...(k % 4 === 0 &&
          letter !== undefined && { shortcut: scope === "workspace" ? ["Alt", letter] : ["Alt", "Shift", letter] }),
      };
    });
  });
}

/** Whether a command with this rule can run on this many selected rows. */
export function allows(rule: Rule, selected: number) {
  switch (rule) {
    case "always":
      return true;
    case "single":
      return selected === 1;
    case "multiple":
      return selected >= 2;
    case "all":
      return selected === ROWS;
    case "never":
      return false;
  }
}

/** The rows of a panel, as the page names them. */
export const rowId = (panel: number, row: number) => `${titles[panel]} ${row + 1}`;

/** What the page records when a command runs. */
export interface CommandRun {
  readonly id: string;
  readonly surface: "context" | "dropdown" | "palette" | "shortcut";
  /** The rows the command ran on: its panel's selection, or every selected row for the workspace. */
  readonly rows: readonly string[];
}

/** What the page records of each key press: the chord, and whether a binding took it. */
export interface KeyRecord {
  readonly keys: string;
  readonly taken: boolean;
}

/** The page's records, on `window`. */
export interface ParityRecords {
  readonly runs: CommandRun[];
  readonly keys: KeyRecord[];
}
