// Conditions used by manifests (`when`) and code markers (`@bodyshell:if`):
// module names combined with `!`, `&&`, `||` and parentheses, e.g. `gallery && (agents || usage)`. A name may also
// be `component:<name>`, which holds when the project keeps that component (code markers only).

import { TemplateError } from './errors.js';

type Token = { kind: 'name'; value: string } | { kind: 'op'; value: '!' | '&&' | '||' | '(' | ')' };

function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < source.length) {
    const c = source[i]!;
    if (/\s/.test(c)) {
      i++;
    } else if (c === '(' || c === ')' || c === '!') {
      tokens.push({ kind: 'op', value: c });
      i++;
    } else if (source.startsWith('&&', i) || source.startsWith('||', i)) {
      tokens.push({ kind: 'op', value: source.slice(i, i + 2) as '&&' | '||' });
      i += 2;
    } else {
      const match = /^(?:component:)?[A-Za-z0-9_-]+/.exec(source.slice(i));
      if (!match) throw new TemplateError(`Unexpected character "${c}" in condition "${source}"`);
      tokens.push({ kind: 'name', value: match[0] });
      i += match[0].length;
    }
  }
  return tokens;
}

/** Evaluates a condition against the set of selected modules. */
export function evaluate(source: string, selected: ReadonlySet<string>): boolean {
  const tokens = tokenize(source);
  let pos = 0;
  const peek = () => tokens[pos];

  const parseOr = (): boolean => {
    let value = parseAnd();
    while (peek()?.kind === 'op' && peek()!.value === '||') {
      pos++;
      const right = parseAnd();
      value = value || right;
    }
    return value;
  };
  const parseAnd = (): boolean => {
    let value = parseUnary();
    while (peek()?.kind === 'op' && peek()!.value === '&&') {
      pos++;
      const right = parseUnary();
      value = value && right;
    }
    return value;
  };
  const parseUnary = (): boolean => {
    const token = tokens[pos++];
    if (!token) throw new TemplateError(`Condition "${source}" ends too early`);
    if (token.kind === 'name') return selected.has(token.value);
    if (token.value === '!') return !parseUnary();
    if (token.value === '(') {
      const value = parseOr();
      const close = tokens[pos++];
      if (!close || close.kind !== 'op' || close.value !== ')') throw new TemplateError(`Missing ")" in condition "${source}"`);
      return value;
    }
    throw new TemplateError(`Unexpected "${token.value}" in condition "${source}"`);
  };

  const result = parseOr();
  if (pos !== tokens.length) throw new TemplateError(`Unexpected "${tokens[pos]!.value}" in condition "${source}"`);
  return result;
}

/** Module names a condition mentions, to check them against the manifest. */
export function namesIn(source: string): string[] {
  return tokenize(source)
    .filter((t): t is { kind: 'name'; value: string } => t.kind === 'name')
    .map((t) => t.value);
}
