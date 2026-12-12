// English and French: every text of the interface in both languages, every key in use, and the language choice.

import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, it } from 'node:test';
import { cleanup } from 'ink-testing-library';
import { en } from '../src/i18n/en.js';
import { fr } from '../src/i18n/fr.js';
import { CATALOGS, translator, type MessageKey } from '../src/i18n/index.js';
import { resolveLanguage } from '../src/i18n/names.js';
import { PAGES } from '../src/pages/index.js';
import { systemLanguage } from '../src/terminal.js';
import { ENV, KEY, lines, press, renderApp, ROOT } from './helpers.js';

afterEach(cleanup);

const keys = Object.keys(en) as MessageKey[];
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

const CATALOGUES = ['en.ts', 'fr.ts'].map((name) => join(ROOT, 'src', 'i18n', name));

/** Every source file except the catalogues themselves. */
function sources(dir = join(ROOT, 'src')): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name);
    if (e.isDirectory()) return sources(path);
    return /\.tsx?$/.test(e.name) && !CATALOGUES.includes(path) ? [path] : [];
  });
}

describe('the catalogues', () => {
  it('hold every text of the interface in English and in French', () => {
    assert.deepEqual(Object.keys(fr).sort(), [...keys].sort());
    for (const key of keys) {
      assert.ok(en[key].trim(), `${key} is empty in English`);
      assert.ok(fr[key].trim(), `${key} is empty in French`);
    }
  });

  it('give both languages the same placeholders', () => {
    for (const key of keys) assert.deepEqual(placeholders(fr[key]), placeholders(en[key]), key);
  });

  it('have no key the code does not use, and the code uses no key they lack', () => {
    const code = sources()
      .map((f) => readFileSync(f, 'utf8'))
      .join('\n');
    const unused = keys.filter((key) => !code.includes(`'${key}'`));
    assert.deepEqual(unused, [], 'keys of en.ts that no source file names');
    const called = [...code.matchAll(/\bt\('([\w.]+)'/g)].map((m) => m[1]!);
    assert.deepEqual(
      called.filter((key) => !(key in en)),
      [],
      't() calls with a key en.ts lacks',
    );
  });

  it('fill placeholders and leave unknown ones as written', () => {
    const t = translator('fr');
    assert.equal(t('shell.saveFailed', { reason: 'disque plein' }), 'Les réglages n’ont pas pu être enregistrés : disque plein');
    assert.equal(translator('en')('shell.saveFailed'), 'The settings could not be saved: {reason}');
    assert.equal(Object.keys(CATALOGS).join(), 'en,fr');
  });
});

describe('the language', () => {
  it('is English by default', () => {
    assert.equal(resolveLanguage('system', 'en'), 'en');
    const { frame } = renderApp();
    assert.match(lines(frame())[0]!, /Home .*English$/);
  });

  it('"System" reads LC_ALL, LC_MESSAGES then LANG, and falls back on English', () => {
    assert.equal(systemLanguage({ LANG: 'fr_FR.UTF-8' }, 'linux'), 'fr');
    assert.equal(systemLanguage({ LC_ALL: 'en_GB.UTF-8', LANG: 'fr_FR.UTF-8' }, 'linux'), 'en');
    assert.equal(systemLanguage({ LC_MESSAGES: 'fr_CA', LANG: 'en_US' }, 'linux'), 'fr');
    assert.equal(systemLanguage({ LANG: 'de_DE.UTF-8' }, 'linux'), 'en');
    assert.equal(systemLanguage({}, 'linux', 'fr-FR'), 'en', 'outside Windows, only the variables count');
    assert.equal(systemLanguage({}, 'win32', 'fr-FR'), 'fr', "on Windows, the user's language");
    const { frame } = renderApp({ env: { ...ENV, systemLanguage: 'fr' } });
    assert.match(lines(frame())[0]!, /Accueil .*Français$/);
  });

  it('is chosen on the Appearance page, and every text changes at once', async () => {
    const { frame, stdin, saved } = renderApp({ initialPage: 'appearance' });
    // The language is the second setting: System, English, Français.
    await press(stdin, KEY.tab, KEY.down, KEY.right, KEY.right);
    assert.equal(saved.at(-1)?.language, 'fr');
    const shown = frame();
    assert.match(lines(shown)[0]!, /Apparence +sombre · Français · sans couleur$/);
    for (const page of PAGES) assert.match(shown, new RegExp(fr[page.title]));
    assert.match(shown, /\[ Français +▾ \]/);
    assert.match(lines(shown).at(-1)!, /←→ changer {2}Entrée choisir {2}Tab zone/);
    await press(stdin, KEY.left, KEY.left);
    assert.match(lines(frame())[0]!, /Appearance +dark · English/);
  });
});
