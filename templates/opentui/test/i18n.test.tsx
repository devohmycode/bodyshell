// English and French: every text of the interface in both languages, every key in use, and the language choice.

import { afterEach, describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { en } from '../src/i18n/en.ts';
import { fr } from '../src/i18n/fr.ts';
import { CATALOGS, translator, type MessageKey } from '../src/i18n/index.ts';
import { resolveLanguage } from '../src/i18n/names.ts';
import { PAGES } from '../src/pages/index.ts';
import { systemLanguage } from '../src/terminal.ts';
import { cleanup, ENV, KEY, renderApp, ROOT } from './helpers.tsx';

afterEach(cleanup);

const keys = Object.keys(en) as MessageKey[];
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

/** Every source file except the catalogues themselves. */
function sources(dir = join(ROOT, 'src')): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'i18n' ? [join(path, 'index.ts'), join(path, 'names.ts')] : sources(path);
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

describe('the catalogues', () => {
  test('hold every text of the interface in English and in French', () => {
    expect(Object.keys(fr).sort()).toEqual([...keys].sort());
    for (const key of keys) {
      expect(en[key].trim()).not.toBe('');
      expect(fr[key].trim()).not.toBe('');
    }
  });

  test('give both languages the same placeholders', () => {
    const different = keys.filter((key) => placeholders(fr[key]).join() !== placeholders(en[key]).join());
    expect(different).toEqual([]);
  });

  test('have no key the code does not use, and the code uses no key they lack', () => {
    const code = sources()
      .map((file) => readFileSync(file, 'utf8'))
      .join('\n');
    // Keys of en.ts that no source file names.
    expect(keys.filter((key) => !code.includes(`'${key}'`))).toEqual([]);
    // t() calls with a key en.ts lacks.
    const called = [...code.matchAll(/\bt\('([\w.]+)'/g)].map((m) => m[1]!);
    expect(called.filter((key) => !(key in en))).toEqual([]);
  });

  test('fill placeholders and leave unknown ones as written', () => {
    expect(translator('fr')('shell.saveFailed', { reason: 'disque plein' })).toBe('Les réglages n’ont pas pu être enregistrés : disque plein');
    expect(translator('en')('shell.saveFailed')).toBe('The settings could not be saved: {reason}');
    expect(Object.keys(CATALOGS).join()).toBe('en,fr');
  });
});

describe('the language', () => {
  test('is "System" by default, which gives English when the device is not in French', async () => {
    expect(resolveLanguage('system', 'en')).toBe('en');
    const app = await renderApp();
    expect(app.lines()[0]).toMatch(/Home .*English$/);
  });

  test('"System" reads LC_ALL, LC_MESSAGES then LANG, and falls back on English', async () => {
    expect(systemLanguage({ LANG: 'fr_FR.UTF-8' }, 'linux')).toBe('fr');
    expect(systemLanguage({ LC_ALL: 'en_GB.UTF-8', LANG: 'fr_FR.UTF-8' }, 'linux')).toBe('en');
    expect(systemLanguage({ LC_MESSAGES: 'fr_CA', LANG: 'en_US' }, 'linux')).toBe('fr');
    expect(systemLanguage({ LANG: 'de_DE.UTF-8' }, 'linux')).toBe('en');
    // Outside Windows, only the variables count; on Windows, the user's language.
    expect(systemLanguage({}, 'linux', 'fr-FR')).toBe('en');
    expect(systemLanguage({}, 'win32', 'fr-FR')).toBe('fr');
    const app = await renderApp({ env: { ...ENV, systemLanguage: 'fr' } });
    expect(app.lines()[0]).toMatch(/Accueil .*Français$/);
  });

  test('is chosen on the Appearance page, and every text changes at once', async () => {
    const app = await renderApp({ initialPage: 'appearance' });
    // The language is the second setting: System, English, Français.
    await app.press(KEY.tab, KEY.down, KEY.right, KEY.right);
    expect(app.saved.at(-1)?.language).toBe('fr');
    const shown = app.frame();
    expect(app.lines()[0]).toMatch(/Apparence +sombre · Français · sans couleur$/);
    for (const page of PAGES) expect(shown).toContain(fr[page.title]);
    expect(shown).toMatch(/\[ Français +▾ \]/);
    expect(app.lines().at(-1)).toMatch(/←→ changer {2}Entrée choisir {2}Tab zone/);
    await app.press(KEY.left, KEY.left);
    expect(app.lines()[0]).toMatch(/Appearance +dark · English/);
  });

  test('every page fits in French too, at 80 × 24 and at 60 × 20', async () => {
    for (const [columns, rows] of [
      [80, 24],
      [60, 20],
    ] as const) {
      for (const page of PAGES) {
        const app = await renderApp({ columns, rows, settings: { language: 'fr', pane: columns >= 70 }, initialPage: page.id });
        const shown = app.lines();
        expect(shown.length).toBe(rows);
        expect(shown[0]).toContain(fr[page.title]);
        for (const line of shown.slice(1, rows - 1)) expect(line).toMatch(/[┐│┘]$/);
        await cleanup();
      }
    }
  });
});
