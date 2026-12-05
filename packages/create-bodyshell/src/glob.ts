// A small glob matcher for manifest paths: `**` (any depth), `*`, `?` and `{a,b}`.
// Paths are always relative and use forward slashes.

import { TemplateError } from './errors.js';

const cache = new Map<string, RegExp>();

function toRegExp(glob: string): RegExp {
  let out = '';
  let i = 0;
  while (i < glob.length) {
    const c = glob[i]!;
    if (c === '*') {
      if (glob[i + 1] === '*') {
        // `**/` matches zero or more directories, a trailing `**` matches everything below.
        if (glob[i + 2] === '/') {
          out += '(?:.*/)?';
          i += 3;
        } else {
          out += '.*';
          i += 2;
        }
      } else {
        out += '[^/]*';
        i++;
      }
    } else if (c === '?') {
      out += '[^/]';
      i++;
    } else if (c === '{') {
      const end = glob.indexOf('}', i);
      if (end < 0) throw new TemplateError(`Unclosed "{" in glob "${glob}"`);
      const options = glob.slice(i + 1, end).split(',').map((o) => toRegExp(o).source.slice(1, -1));
      out += `(?:${options.join('|')})`;
      i = end + 1;
    } else {
      out += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
      i++;
    }
  }
  return new RegExp(`^${out}$`);
}

export function matches(glob: string, path: string): boolean {
  let re = cache.get(glob);
  if (!re) {
    re = toRegExp(glob);
    cache.set(glob, re);
  }
  // A plain directory path also matches everything below it.
  return re.test(path) || (!/[*?{]/.test(glob) && path.startsWith(glob.endsWith('/') ? glob : `${glob}/`));
}

export function matchesAny(globs: readonly string[] | undefined, path: string): boolean {
  return !!globs?.some((g) => matches(g, path));
}
