// Errors with a stable code, so that an agent knows what went wrong without reading the message. With --json, a
// failed command prints `{ "ok": false, "error": { "code", "message", "hint", "details"? } }` on standard
// output (schema/error.schema.json); without it, the message, its code and the hint go to standard error.

/** Every code a command can fail with; schema/error.schema.json lists the same ones. */
export const ERROR_CODES = [
  'E_USAGE',
  'E_NOT_EMPTY',
  'E_UNKNOWN_STACK',
  'E_UNKNOWN_PROFILE',
  'E_UNKNOWN_MODULE',
  'E_UNKNOWN_COMPONENT',
  'E_UNKNOWN_NEED',
  'E_INVALID_SELECTION',
  'E_UNKNOWN_VERSION',
  'E_NOT_A_PROJECT',
  'E_DIRTY_TREE',
  'E_CONFLICT',
  'E_UNSUPPORTED',
  'E_EXISTS',
  'E_MISSING_ANCHOR',
  'E_UNKNOWN_ITEM',
  'E_INVALID_ITEM',
  'E_TOOLKIT_MISSING',
  'E_TOOLKIT_VERSION',
  'E_CHECK_FAILED',
  'E_AUTH',
  'E_RATE_LIMIT',
  'E_NOT_FOUND',
  'E_NETWORK',
  'E_TEMPLATE',
  'E_INTERNAL',
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

/** When each code happens: `create-bodyshell docs` writes the tables of the README and of the skill from it. */
export const ERROR_WHEN: Record<ErrorCode, string> = {
  E_USAGE: 'an argument or option is missing, unknown or malformed',
  E_NOT_EMPTY: 'the folder to create exists and is not empty',
  E_UNKNOWN_STACK: 'no template of that stack',
  E_UNKNOWN_PROFILE: 'the template has no such profile',
  E_UNKNOWN_MODULE: 'the template has no such module (for `add`: no such module or component)',
  E_UNKNOWN_COMPONENT: 'the template has no such component',
  E_UNKNOWN_NEED: '`recommend`: a need it does not understand',
  E_INVALID_SELECTION: '`--without` leaves out a required module, or one that a kept module needs',
  E_UNKNOWN_VERSION: 'no such release of the template',
  E_NOT_A_PROJECT: 'no readable `bodyshell.json` in the current folder',
  E_DIRTY_TREE: '`add`: tracked files have changes not yet committed',
  E_CONFLICT: "`add`: the template's change meets the project's on the same lines; the patch is saved in the project",
  E_UNSUPPORTED: '`new`: not a React or Vue project',
  E_EXISTS: '`new`: the name is taken (a file, a route, a section of texts); `add`: a file of a native item is in the project with other content',
  E_MISSING_ANCHOR: '`new`: a file, or a marked line, that it writes to is missing',
  E_UNKNOWN_ITEM: '`add`: no native registry item at that name, file or address',
  E_INVALID_ITEM: '`add`: the file is not a native registry item, or writes outside the project',
  E_TOOLKIT_MISSING:
    '`add`: the project does not name the toolkit a native item is written for (in its Cargo.lock, uv.lock, .csproj, pubspec.yaml, go.mod or package.json), or has no such file',
  E_TOOLKIT_VERSION: '`add`: the project locks or asks for a version of the toolkit that the native item does not accept',
  E_CHECK_FAILED: '`verify`: a check failed (the answer also has the steps)',
  E_AUTH: 'GitHub refused: a private repository needs a token',
  E_RATE_LIMIT: "GitHub's rate limit is reached",
  E_NOT_FOUND: 'GitHub has no such branch, tag, commit or path',
  E_NETWORK: 'GitHub could not be reached, or failed on its side',
  E_TEMPLATE: 'the template itself is wrong (manifest, components, markers)',
  E_INTERNAL: 'a bug of create-bodyshell',
};

/** What to do about each kind of failure, when the place that fails has nothing more precise to say. */
export const DEFAULT_HINTS: Record<ErrorCode, string> = {
  E_USAGE: 'Run "npx create-bodyshell --help" for the commands and their options.',
  E_NOT_EMPTY: 'Choose a new folder, or empty this one.',
  E_UNKNOWN_STACK: '"npx create-bodyshell list" lists the templates.',
  E_UNKNOWN_PROFILE: '"npx create-bodyshell list --stack <stack>" lists the profiles of a template.',
  E_UNKNOWN_MODULE: '"npx create-bodyshell list --stack <stack>" lists the modules of a template.',
  E_UNKNOWN_COMPONENT: '"npx create-bodyshell list --stack <stack> --components" lists the components of a template.',
  E_UNKNOWN_NEED: '"npx create-bodyshell recommend" alone describes the needs it understands.',
  E_INVALID_SELECTION: 'Keep the modules that the others need, and every required one.',
  E_UNKNOWN_VERSION: 'Choose a released version, or give a branch, tag or commit with --ref.',
  E_NOT_A_PROJECT: 'Run the command at the root of a project made by create-bodyshell, where bodyshell.json is.',
  E_DIRTY_TREE: 'Commit or stash the changes first: "add" merges the template\'s code into the project.',
  E_CONFLICT: 'Resolve the conflicts in the files git lists, then delete the saved patch.',
  E_UNSUPPORTED: 'Follow the recipes of the project\'s AGENTS.md instead.',
  E_EXISTS: 'Choose another name.',
  E_MISSING_ANCHOR: 'Follow the recipe of the project\'s AGENTS.md instead.',
  E_UNKNOWN_ITEM: 'Check the name against the registry\'s registry.json, or the file or address.',
  E_INVALID_ITEM: 'Take the item from a registry that create-bodyshell wrote (registry/<stack>/).',
  E_TOOLKIT_MISSING:
    'Run "add" at the root of the project, and give it the toolkit as its ecosystem does (a Rust crate: build once, so that Cargo.lock names it).',
  E_TOOLKIT_VERSION: 'Move the project to the version the item is written for, or take the items of a release written for its version.',
  E_CHECK_FAILED: 'Read the output of the failed checks (steps[].output with --json), fix the project and run verify again.',
  E_AUTH: 'A private repository needs GITHUB_TOKEN (or GH_TOKEN) in the environment, or "gh auth login".',
  E_RATE_LIMIT: 'Wait for the limit to reset, or set GITHUB_TOKEN, which raises it.',
  E_NOT_FOUND: 'Check --repo, --ref and --version.',
  E_NETWORK: 'Check the connection and try again, or use a local checkout of the repository with --source <path>.',
  E_TEMPLATE: 'The template itself is wrong: report it to its authors, with the message.',
  E_INTERNAL: 'This is a bug of create-bodyshell: report it, with the command that led to it.',
};

export interface ErrorExtra {
  hint?: string;
  /** Facts an agent can act on: the unknown names and those that exist, the files concerned… */
  details?: Record<string, unknown>;
}

export class BodyshellError extends Error {
  readonly code: ErrorCode;
  readonly hint: string;
  readonly details: Record<string, unknown> | undefined;

  constructor(code: ErrorCode, message: string, extra: ErrorExtra = {}) {
    super(message);
    this.code = code;
    this.hint = extra.hint ?? DEFAULT_HINTS[code];
    this.details = extra.details;
  }

  toJSON(): { code: ErrorCode; message: string; hint: string; details?: Record<string, unknown> } {
    return { code: this.code, message: this.message, hint: this.hint, ...(this.details ? { details: this.details } : {}) };
  }
}

/** An error in a template itself (its manifest, its components, its markers): E_TEMPLATE unless said otherwise. */
export class TemplateError extends BodyshellError {
  constructor(message: string, code: ErrorCode = 'E_TEMPLATE', extra: ErrorExtra = {}) {
    super(code, message, extra);
  }
}

/** Any error as a coded one: what the code did not foresee is E_INTERNAL. */
export function asBodyshellError(e: unknown): BodyshellError {
  if (e instanceof BodyshellError) return e;
  return new BodyshellError('E_INTERNAL', e instanceof Error ? e.message : String(e));
}
