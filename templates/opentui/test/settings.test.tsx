// The settings: where the file is, how it is read and written, and that a change made in the app is found at the
// next launch.

import { afterEach, describe, expect, test } from 'bun:test';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { configDir, DEFAULTS, formatSettings, loadSettings, parseSettings, saveSettings, settingsFile, type Settings } from '../src/settings.ts';
import { App } from '../src/shell/app.tsx';
import { cleanup, ENV, KEY, mount, renderApp, tempDir } from './helpers.tsx';

afterEach(cleanup);

/** The app as a launch draws it: its settings read from the file, and written to it when one changes. */
const launch = (file: string, page?: string) => mount(<App env={ENV} settingsPath={file} initialSettings={loadSettings(file)} initialPage={page} />, 80, 24);

describe('the configuration folder', () => {
  test('is BODYSHELL_CONFIG_DIR when it is set', () => {
    expect(configDir({ BODYSHELL_CONFIG_DIR: '/tmp/elsewhere', APPDATA: 'C:\\Users\\me\\AppData\\Roaming' }, 'win32', '/home/me')).toBe('/tmp/elsewhere');
  });

  test("is the system's folder for the app otherwise", () => {
    expect(configDir({ APPDATA: 'C:\\Roaming' }, 'win32', 'C:\\Users\\me')).toBe(join('C:\\Roaming', 'bodyshell'));
    expect(configDir({}, 'win32', 'C:\\Users\\me')).toBe(join('C:\\Users\\me', 'AppData', 'Roaming', 'bodyshell'));
    expect(configDir({}, 'darwin', '/Users/me')).toBe(join('/Users/me', 'Library', 'Application Support', 'bodyshell'));
    expect(configDir({ XDG_CONFIG_HOME: '/home/me/.cfg' }, 'linux', '/home/me')).toBe(join('/home/me/.cfg', 'bodyshell'));
    expect(configDir({}, 'linux', '/home/me')).toBe(join('/home/me', '.config', 'bodyshell'));
  });
});

describe('settings.toml', () => {
  test('gives the defaults when it is missing or unreadable', () => {
    const { dir, done } = tempDir();
    try {
      expect(loadSettings(join(dir, 'missing.toml'))).toEqual(DEFAULTS);
      writeFileSync(join(dir, 'broken.toml'), 'theme = "dark\nlanguage = ');
      expect(loadSettings(join(dir, 'broken.toml'))).toEqual(DEFAULTS);
    } finally {
      done();
    }
  });

  test('replaces a value the app does not know by its default, and keeps the others', () => {
    expect(parseSettings('theme = "purple"\nlanguage = "fr"\nsymbols = 3\npane = "no"\n')).toEqual({ ...DEFAULTS, language: 'fr' });
    expect(parseSettings('theme = "light"   # a comment\npane = false\nunknown = 1\n')).toEqual({ ...DEFAULTS, theme: 'light', pane: false });
  });

  test('is written with the values each setting takes, and read back the same', () => {
    const { dir, done } = tempDir();
    try {
      const file = settingsFile(join(dir, 'nested', 'app'));
      const settings: Settings = { theme: 'light', language: 'fr', symbols: 'ascii', pane: false };
      saveSettings(file, settings);
      expect(loadSettings(file)).toEqual(settings);
      const text = readFileSync(file, 'utf8');
      expect(text).toBe(formatSettings(settings));
      expect(text).toMatch(/^theme = "light" +# system, dark, light$/m);
      expect(text).toMatch(/^pane = false/m);
      // Written beside itself, then moved over: nothing else is left in the folder.
      expect(readdirSync(join(dir, 'nested', 'app'))).toEqual(['settings.toml']);
    } finally {
      done();
    }
  });
});

describe('a changed setting', () => {
  test('is found at the next launch', async () => {
    const { dir, done } = tempDir();
    try {
      const file = settingsFile(dir);
      const first = await launch(file, 'appearance');
      // The theme is the first control of the page (System, Dark, Light), the language the second.
      await first.press(KEY.tab, KEY.right, KEY.right, KEY.down, KEY.right, KEY.right);
      expect(first.lines()[0]).toMatch(/clair · Français/);
      await cleanup();

      expect(existsSync(file)).toBe(true);
      expect(loadSettings(file)).toEqual({ ...DEFAULTS, theme: 'light', language: 'fr' });
      expect(readFileSync(file, 'utf8')).toMatch(/^language = "fr"/m);
      const second = await launch(file, 'appearance');
      expect(second.lines()[0]).toMatch(/Apparence +clair · Français/);
      expect(second.frame()).toContain('(•) Clair');
    } finally {
      await cleanup();
      done();
    }
  });

  test('a folded pane stays folded at the next launch', async () => {
    const { dir, done } = tempDir();
    try {
      const file = settingsFile(dir);
      const first = await launch(file);
      await first.press(KEY.ctrlB);
      await cleanup();
      expect(loadSettings(file).pane).toBe(false);
      const second = await launch(file);
      expect(second.frame()).not.toContain('Pages');
    } finally {
      await cleanup();
      done();
    }
  });

  test('that cannot be written is said in a notification, and still applies', async () => {
    const app = await renderApp({
      initialPage: 'appearance',
      save: () => {
        throw new Error('read-only folder');
      },
    });
    await app.press(KEY.tab, KEY.right);
    expect(app.frame()).toContain('The settings could not be saved: read-only folder');
    expect(app.frame()).toContain('(•) Dark');
  });
});
