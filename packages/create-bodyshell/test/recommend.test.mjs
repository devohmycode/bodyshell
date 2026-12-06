// `recommend`: a table of cases, needs and the templates expected first, on this repository's templates. The rules
// are data (needs.json): a case that fails says that a rule, or a template's facets, changed.

import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createCommand, recommend } from '../dist/recommend.js';
import { localStacks } from '../dist/source.js';

const here = fileURLToPath(new URL('.', import.meta.url));
const repo = join(here, '..', '..', '..');
const manifests = localStacks(repo);
const byStack = (s) => manifests.find((m) => m.stack === s);

/**
 * The templates that share the best score: the stable ones when there are some, so that a template still being built
 * (experimental) changes no case until it is stable, and then the case says so.
 */
function first(answer) {
  const top = answer.ranking.filter((r) => r.score === answer.ranking[0]?.score);
  const stable = top.filter((r) => r.maturity === 'stable');
  return (stable.length ? stable : top).map((r) => r.stack).sort();
}

const CASES = [
  // Needs, the templates expected first (in any order).
  ['web,shadcn', ['react', 'svelte', 'vue']],
  ['web,agent-ui', ['react', 'vue']],
  ['web,files', ['react', 'vue']],
  ['desktop,agent-ui,rust', ['gpui-ce']],
  ['app-agent', ['gpui-ce']],
  ['files,csharp', ['avalonia']],
  ['desktop,c#,linux', ['avalonia']],
  ['no-webview,windows', ['avalonia', 'egui', 'flutter', 'gpui', 'gpui-ce', 'pyside', 'slint', 'winui', 'zgx']],
  ['macos,native,rust', ['egui', 'gpui', 'gpui-ce', 'slint', 'zgx']],
  ['desktop,typescript', ['angular', 'react', 'solid', 'svelte', 'vue']],
  ['desktop,python', ['pyside']],
  ['terminal,go', ['bubbletea', 'tview']],
  ['tui,python', ['textual']],
  ['terminal,rust', ['ratatui']],
  ['terminal,ts', ['ink', 'opentui']],
  ['terminal,c#', ['terminalgui']],
  ['terminal,cpp', ['ftxui']],
  ['dart', ['flutter']],
];

for (const [needs, expected] of CASES) {
  test(`recommend ${needs} → ${expected.join(', ')}`, () => {
    const answer = recommend(manifests, needs.split(','));
    assert.deepEqual(first(answer), expected);
    assert.deepEqual(answer.uncovered, []);
    for (const r of answer.ranking) assert.match(r.command, new RegExp(`^npx create-bodyshell my-app --stack ${r.stack} --profile [a-z-]+`));
  });
}

test('recommend: a need no template meets, words for the same need, the order of the ranking', () => {
  const phones = recommend(manifests, ['mobile']);
  assert.deepEqual([phones.ranking, phones.uncovered], [[], ['mobile']]);
  const same = recommend(manifests, ['rust', 'Rust', 'terminal', 'tui']);
  assert.deepEqual(same.needs.map((n) => [n.id, n.asked]), [['rust', 'rust'], ['terminal', 'terminal']]);
  // The most needs met first, then the stable templates, then by name; the reason says what is met and what is not.
  const ranks = recommend(manifests, ['terminal']).ranking.map((r) => r.stack);
  assert.deepEqual(ranks, [...ranks].sort(), 'templates that tie, all stable, come by name');
  const oneExperimental = manifests.map((m) => (m.stack === 'bubbletea' ? { ...m, facets: { ...m.facets, maturity: 'experimental' } } : m));
  const last = recommend(oneExperimental, ['terminal']).ranking.at(-1);
  assert.equal(last.stack, 'bubbletea', 'an experimental template comes after the stable ones it ties with');
  assert.match(last.reason, / \(experimental template\)$/);
  const avalonia = recommend(manifests, ['files', 'rust']).ranking.find((r) => r.stack === 'avalonia');
  assert.equal(avalonia.reason, '1 of 2 needs: a file browser page; not: code in Rust');
  assert.deepEqual([avalonia.covers, avalonia.misses], [['files'], ['rust']]);
  assert.throws(() => recommend(manifests, ['desktop', 'blockchain']), (e) => e.code === 'E_UNKNOWN_NEED' && e.details.unknown[0] === 'blockchain');
  assert.ok(recommend(manifests, []).vocabulary.some((n) => n.id === 'agent-ui' && n.aliases.includes('chat')));
});

test('recommend: the command keeps the modules the needs ask for, in the smallest profile that has them', () => {
  assert.equal(createCommand(byStack('gpui-ce'), ['agents']), 'npx create-bodyshell my-app --stack gpui-ce --profile agent');
  assert.equal(createCommand(byStack('vue'), ['agents']), 'npx create-bodyshell my-app --stack vue --profile agent');
  assert.equal(createCommand(byStack('vue'), ['desktop']), 'npx create-bodyshell my-app --stack vue --profile minimal');
  // No profile but the one of every module has both: the smallest that has one of them, and --with for the other.
  assert.equal(createCommand(byStack('vue'), ['agents', 'files']), 'npx create-bodyshell my-app --stack vue --profile files --with agents');
  // Without a module to keep, the template's own default.
  assert.equal(createCommand(byStack('avalonia'), []), 'npx create-bodyshell my-app --stack avalonia --profile files');
  const vue = recommend(manifests, ['web', 'agent-ui', 'files']).ranking.find((r) => r.stack === 'vue');
  assert.equal(vue.command, 'npx create-bodyshell my-app --stack vue --profile files --with agents');
});
