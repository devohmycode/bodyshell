// The new app's names, derived from the folder name or from --name.

import { BodyshellError } from './errors.js';

export interface AppNames {
  /** Display name, as typed: "My Agent". */
  name: string;
  /** Kebab case, for packages, folders and binaries: "my-agent". */
  slug: string;
  /** Snake case, for Rust crates and identifiers: "my_agent". */
  snake: string;
  /** Upper snake case, for environment variables and constants: "MY_AGENT". */
  constant: string;
  /** Pascal case, for .NET namespaces and types: "MyAgent". */
  pascal: string;
  /** Reverse-domain identifier for Tauri, Electron and bundles: "com.example.my-agent". */
  id: string;
  /** First letter of the display name, for a monogram: "M". */
  initial: string;
}

function words(input: string): string[] {
  return input
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean);
}

export function deriveNames(folderOrName: string, options: { name?: string; id?: string } = {}): AppNames {
  const base = options.name ?? folderOrName;
  const parts = words(base).map((w) => w.toLowerCase());
  if (!parts.length) throw new BodyshellError('E_USAGE', `Cannot make an app name out of "${base}"`);
  const slug = parts.join('-');
  let pascal = parts.map((w) => w[0]!.toUpperCase() + w.slice(1)).join('');
  // .NET namespaces and Rust crates cannot start with a digit.
  if (/^[0-9]/.test(pascal)) pascal = `App${pascal}`;
  const snake = /^[0-9]/.test(slug) ? `app_${parts.join('_')}` : parts.join('_');
  const name =
    options.name ??
    parts.map((w) => w[0]!.toUpperCase() + w.slice(1)).join(' ');
  const id = options.id ?? `com.example.${slug}`;
  if (!/^[A-Za-z][A-Za-z0-9-]*(\.[A-Za-z0-9-]+)+$/.test(id)) {
    throw new BodyshellError('E_USAGE', `"${id}" is not a valid reverse-domain identifier (example: com.example.my-app)`);
  }
  const initial = (/[A-Za-z0-9]/.exec(name.normalize('NFKD'))?.[0] ?? 'A').toUpperCase();
  return { name, slug, snake, constant: snake.toUpperCase(), pascal, id, initial };
}

/** Fills `{name}`, `{slug}`, `{snake}`, `{constant}`, `{pascal}`, `{id}` and `{initial}` in a manifest string. */
export function fill(template: string, names: AppNames): string {
  return template.replace(/\{(name|slug|snake|constant|pascal|id|initial)\}/g, (_, key: keyof AppNames) => names[key]);
}
