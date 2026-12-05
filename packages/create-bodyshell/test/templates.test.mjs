// The translation checks the native templates ship in their projects (`scripts/check-messages.mjs`, which
// `create-bodyshell verify` runs): they pass on a project made from the template, and fail once one French
// text is missing. They need nothing but Node, so they run here; the web templates' checks need the
// projects' dependencies and run in CI.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const repo = join(here, '..', '..', '..');
const cli = join(here, '..', 'dist', 'cli.js');

function find(dir, end) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, e.name);
    if (e.isDirectory()) {
      const found = find(full, end);
      if (found) return found;
    } else if (full.replaceAll('\\', '/').endsWith(end)) return full;
  }
  return null;
}

/** Removes the first text of a messages object, at any depth, and returns its key. */
function dropFirst(object, prefix = '') {
  for (const [key, value] of Object.entries(object)) {
    if (typeof value === 'string') {
      delete object[key];
      return `${prefix}${key}`;
    }
    const found = dropFirst(value, `${prefix}${key}.`);
    if (found) return found;
  }
  return null;
}

for (const [stack, frFile] of [
  ['zgx', 'ui/locales/fr.json'],
  ['avalonia', 'Assets/i18n/fr.json'],
]) {
  test(`${stack}: the project's translation check passes, then fails without one French text`, () => {
    const parent = mkdtempSync(join(tmpdir(), `ca-${stack}-`));
    const app = join(parent, 'check-app');
    const made = spawnSync(process.execPath, [cli, app, '--stack', stack, '--profile', 'minimal', '--source', repo, '--no-git', '-y'], { encoding: 'utf8' });
    assert.equal(made.status, 0, made.stderr);
    const check = () => spawnSync(process.execPath, ['scripts/check-messages.mjs'], { cwd: app, encoding: 'utf8' });
    const before = check();
    assert.equal(before.status, 0, before.stdout);
    const fr = find(app, frFile);
    const messages = JSON.parse(readFileSync(fr, 'utf8'));
    const dropped = dropFirst(messages);
    writeFileSync(fr, JSON.stringify(messages, null, 2));
    const after = check();
    assert.equal(after.status, 1);
    assert.match(after.stdout, new RegExp(`missing "${dropped.replaceAll('.', '\\.')}"`));
    rmSync(parent, { recursive: true, force: true });
  });
}
