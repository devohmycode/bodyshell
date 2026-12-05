// `create-bodyshell recommend --needs <needs>`: the templates ranked by the needs they meet, with the reason of each
// rank, the needs no template meets, and the command that creates the project. What a need means is data
// (needs.json, beside this package's schema): a test on a template's facets, modules or components, which this
// file only applies.

import { readFileSync } from 'node:fs';
import { BodyshellError } from './errors.js';
import { resolveModules, type Facets, type Manifest } from './manifest.js';

type ListFacet = 'platforms' | 'languages' | 'rendering';
type ValueFacet = 'desktopShell' | 'maturity';

export type NeedTest =
  | { facet: ListFacet; has: string }
  | { facet: ListFacet; hasAny: string[] }
  | { facet: ValueFacet; is: string | null }
  | { facet: ValueFacet; isNot: string | null }
  | { module: string }
  | { registry: boolean | string }
  | { components: true }
  | { stacks: string[] }
  | { anyOf: NeedTest[] }
  | { allOf: NeedTest[] };

export interface Need {
  id: string;
  aliases?: string[];
  label: string;
  match: NeedTest;
}

export interface Ranked {
  rank: number;
  stack: string;
  /** How many of the needs it meets. */
  score: number;
  covers: string[];
  misses: string[];
  maturity: Facets['maturity'] | null;
  reason: string;
  command: string;
}

export interface Recommendation {
  /** The needs understood, in the order given, with the word that named each. */
  needs: { id: string; label: string; asked: string }[];
  ranking: Ranked[];
  /** Needs that no template meets. */
  uncovered: string[];
  /** Every need the command understands. */
  vocabulary: { id: string; aliases: string[]; label: string }[];
}

export function loadNeeds(): Need[] {
  const data = JSON.parse(readFileSync(new URL('../needs.json', import.meta.url), 'utf8')) as { needs: Need[] };
  return data.needs;
}

const same = (a: unknown, b: unknown) => (typeof a === 'string' && typeof b === 'string' ? a.toLowerCase() === b.toLowerCase() : a === b);

/** Whether a template meets a test. */
export function meets(t: NeedTest, m: Manifest): boolean {
  if ('anyOf' in t) return t.anyOf.some((u) => meets(u, m));
  if ('allOf' in t) return t.allOf.every((u) => meets(u, m));
  if ('module' in t) return Boolean(m.modules[t.module]);
  if ('registry' in t) {
    const format = m.components?.registry?.format ?? null;
    return t.registry === true ? format !== null : t.registry === false ? format === null : format === t.registry;
  }
  if ('components' in t) return Boolean(m.components);
  if ('stacks' in t) return t.stacks.includes(m.stack);
  const f = m.facets;
  if (!f) return false;
  if ('has' in t) return (f[t.facet] as readonly string[]).some((v) => same(v, t.has));
  if ('hasAny' in t) return (f[t.facet] as readonly string[]).some((v) => t.hasAny.some((h) => same(v, h)));
  if ('is' in t) return f[t.facet] === t.is;
  return f[t.facet] !== t.isNot;
}

/** The modules a test that the template meets asks for, so that the command keeps them. */
function modulesOf(t: NeedTest, m: Manifest): string[] {
  if (!meets(t, m)) return [];
  if ('module' in t) return [t.module];
  if ('anyOf' in t || 'allOf' in t) return ('anyOf' in t ? t.anyOf : t.allOf).flatMap((u) => modulesOf(u, m));
  return [];
}

/**
 * The command that creates the project: the smallest profile that keeps the modules the needs ask for; failing one
 * (the profile of every module aside), the smallest that keeps the most of them, with --with for the rest; without
 * such modules, the template's default profile.
 */
export function createCommand(m: Manifest, wanted: string[], folder = 'my-app'): string {
  const base = `npx create-bodyshell ${folder} --stack ${m.stack}`;
  const modules = [...new Set(wanted)].filter((n) => m.modules[n]);
  if (!modules.length) return `${base} --profile ${m.defaultProfile}`;
  const profiles = Object.entries(m.profiles).map(([name, p]) => {
    const kept = resolveModules(m, name).modules;
    return { name, kept, everything: p.modules.includes('*'), missing: modules.filter((n) => !kept.includes(n)) };
  });
  const smallest = (list: typeof profiles) => [...list].sort((a, b) => a.kept.length - b.kept.length)[0];
  const covering = smallest(profiles.filter((p) => !p.missing.length && !p.everything));
  if (covering) return `${base} --profile ${covering.name}`;
  const fewest = Math.min(...profiles.filter((p) => !p.everything).map((p) => p.missing.length));
  const best = smallest(profiles.filter((p) => !p.everything && p.missing.length === fewest));
  if (!best) return `${base} --profile ${smallest(profiles)!.name}`;
  return `${base} --profile ${best.name} --with ${best.missing.join(',')}`;
}

export function recommend(manifests: Manifest[], asked: string[], needs: Need[] = loadNeeds()): Recommendation {
  const vocabulary = needs.map((n) => ({ id: n.id, aliases: n.aliases ?? [], label: n.label }));
  const find = (word: string) => needs.find((n) => same(n.id, word) || (n.aliases ?? []).some((a) => same(a, word)));
  const unknown = asked.filter((w) => !find(w));
  if (unknown.length) {
    const ids = needs.map((n) => n.id);
    const suggestions = ids.filter((id) => unknown.some((u) => id.includes(u.toLowerCase()) || u.toLowerCase().includes(id)));
    throw new BodyshellError('E_UNKNOWN_NEED', `Unknown need: ${unknown.join(', ')}`, {
      hint: `${suggestions.length ? `Did you mean ${suggestions.join(', ')}? ` : ''}The needs: ${ids.join(', ')} ("recommend" alone describes them).`,
      details: { unknown, suggestions, needs: ids },
    });
  }
  // Each need once, in the order given.
  const chosen: { need: Need; asked: string }[] = [];
  for (const word of asked) {
    const need = find(word)!;
    if (!chosen.some((c) => c.need.id === need.id)) chosen.push({ need, asked: word });
  }

  const scored = manifests
    .map((m) => {
      const covers = chosen.filter((c) => meets(c.need.match, m));
      return { m, covers, misses: chosen.filter((c) => !covers.includes(c)) };
    })
    .filter((s) => s.covers.length > 0)
    .sort(
      (a, b) =>
        b.covers.length - a.covers.length ||
        Number(a.m.facets?.maturity !== 'stable') - Number(b.m.facets?.maturity !== 'stable') ||
        a.m.stack.localeCompare(b.m.stack),
    );

  const ranking = scored.map((s, i): Ranked => {
    const maturity = s.m.facets?.maturity ?? null;
    const met = s.covers.map((c) => c.need.label).join('; ');
    const missed = s.misses.length ? `; not: ${s.misses.map((c) => c.need.label).join('; ')}` : '';
    return {
      rank: i + 1,
      stack: s.m.stack,
      score: s.covers.length,
      covers: s.covers.map((c) => c.need.id),
      misses: s.misses.map((c) => c.need.id),
      maturity,
      reason: `${s.covers.length} of ${chosen.length} needs: ${met}${missed}${maturity === 'experimental' ? ' (experimental template)' : ''}`,
      command: createCommand(s.m, s.covers.flatMap((c) => modulesOf(c.need.match, s.m))),
    };
  });
  const uncovered = chosen.filter((c) => !manifests.some((m) => meets(c.need.match, m))).map((c) => c.need.id);
  return { needs: chosen.map((c) => ({ id: c.need.id, label: c.need.label, asked: c.asked })), ranking, uncovered, vocabulary };
}
