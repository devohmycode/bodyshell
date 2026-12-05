// The base components of a windowed template (docs/gui-components.md): every template that draws a window offers
// them under the same names, declares each one to the tool, by its name or an alias, and shows it in its gallery.
// The names are data (base-components.json, beside this package's schema); `check` reports what a template lacks as
// item L8 of docs/template-checklist.md.

import { readFileSync } from 'node:fs';
import { loadCatalog, type Catalog, type Component } from './components.js';
import { readExamples } from './examples.js';
import type { Manifest } from './manifest.js';

export interface BaseComponents {
  /** What `check` makes of a base component a template lacks: a note, or an error that fails the check. */
  missing: 'note' | 'error';
  components: { name: string; group: string }[];
}

export function loadBaseComponents(): BaseComponents {
  return JSON.parse(readFileSync(new URL('../base-components.json', import.meta.url), 'utf8')) as BaseComponents;
}

/** Whether a template draws a window: something other than the terminal renders it. */
export function isWindowed(manifest: Manifest): boolean {
  return manifest.facets?.rendering.some((r) => r !== 'terminal') ?? false;
}

/** The component that answers to a name: the one of that name, or the one that lists it among its aliases. */
export function answering(catalog: Catalog, name: string): Component | undefined {
  return catalog.components.get(name) ?? [...catalog.components.values()].find((c) => c.aliases.includes(name));
}

export interface BaseGaps {
  /** The names no component answers to. */
  undeclared: string[];
  /**
   * The declared names without an example in the gallery, under the name or under the component that answers to it
   * ("checkbox (checkbox-control)"); null when the manifest names no gallery file in `components.examples`. An
   * undeclared name is in `undeclared` only: an example cannot name what is not a component (L5).
   */
  unshown: string[] | null;
}

/**
 * What a template lacks of these names. Throws when its components or its examples cannot be read, which `check`
 * reports on its own.
 */
export function baseGaps(manifest: Manifest, templateDir: string, names: readonly string[]): BaseGaps {
  const catalog = manifest.components ? loadCatalog(manifest, templateDir) : null;
  const examples = manifest.components?.examples?.length ? readExamples(manifest, templateDir) : null;
  const undeclared: string[] = [];
  const unshown: string[] = [];
  for (const name of names) {
    const c = catalog ? answering(catalog, name) : undefined;
    if (!c) undeclared.push(name);
    else if (examples && !examples.has(name) && !examples.has(c.name)) unshown.push(c.name !== name ? `${name} (${c.name})` : name);
  }
  return { undeclared, unshown: examples ? unshown : null };
}
