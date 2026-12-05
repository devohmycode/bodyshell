// The settings: where the file is, how it is read and written, and that a change made in the app is found at the
// next launch.

import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, it } from 'node:test';
import { cleanup, render } from 'ink-testing-library';
import { configDir, DEFAULTS, formatSettings, loadSettings, parseSettings, saveSettings, settingsFile } from '../src/settings.js';
import { App } from '../src/shell/app.js';
import { ENV, KEY, lines, press, strip, tempDir } from './helpers.js';

afterEach(cleanup);

describe('the configuration folder', () => {
  it('is BODYSHELL_CONFIG_DIR when it is set', () => {
    assert.equal(configDir({ BODYSHELL_CONFIG_DIR: '/tmp/elsewhere', APPDATA: 'C:\\Users\\me\\AppData\\Roaming' }, 'win32', '/home/me'), '/tmp/elsewhere');
  });

  it("is the system's folder for the app otherwise", () => {
    assert.equal(configDir({ APPDATA: 'C:\\Roaming' }, 'win32', 'C:\\Users\\me'), join('C:\\Roaming', 'bodyshell'));
    assert.equal(configDir({}, 'darwin', '/Users/me'), join('/Users/me', 'Library', 'Application Support', 'bodyshell'));
    assert.equal(configDir({ XDG_CONFIG_HOME: '/home/me/.cfg' }, 'linux', '/home/me'), join('/home/me/.cfg', 'bodyshell'));
    assert.equal(configDir({}, 'linux', '/home/me'), join('/home/me', '.config', 'bodyshell'));
  });
});

describe('settings.toml', () => {
  it('gives the defaults when it is missing or unreadable', () => {
    const { dir, done } = tempDir();
    try {
      assert.deepEqual(loadSettings(join(dir, 'missing.toml')), DEFAULTS);
      writeFileSync(join(dir, 'broken.toml'), 'theme = "dark\nlanguage = ');
      assert.deepEqual(loadSettings(join(dir, 'broken.toml')), DEFAULTS);
    } finally {
      done();
    }
  });

  it('replaces a value the app does not know by its default, and keeps the others', () => {
    assert.deepEqual(parseSettings('theme = "purple"\nlanguage = "fr"\nsymbols = 3\npane = "no"\n'), { ...DEFAULTS, language: 'fr' });
  });

  it('is written with the values each setting takes, and read back the same', () => {
    const { dir, done } = tempDir();
    try {
      const file = settingsFile(join(dir, 'nested', 'app'));
      const settings = { theme: 'light', language: 'fr', symbols: 'ascii', pane: false } as const;
      saveSettings(file, settings);
      assert.deepEqual(loadSettings(file), settings);
      const text = readFileSync(file, 'utf8');
      assert.equal(text, formatSettings(settings));
      assert.match(text, /^theme = "light" +# system, dark, light$/m);
      assert.match(text, /^pane = false/m);
      // Written beside itself, then moved over: nothing else is left in the folder.
      assert.deepEqual(readdirSync(join(dir, 'nested', 'app')), ['settings.toml']);
    } finally {
      done();
    }
  });
});

describe('a changed setting', () => {
  it('is found at the next launch', async () => {
    const { dir, done } = tempDir();
    try {
      const file = settingsFile(dir);
      const launch = () =>
        render(<App env={ENV} settingsPath={file} initialSettings={loadSettings(file)} size={{ columns: 80, rows: 24 }} initialPage="appearance" />);

      const first = launch();
      // The theme is the first control of the page: System, then Dark, then Light.
      await press(first.stdin, KEY.tab, KEY.right, KEY.right, KEY.down, KEY.right, KEY.right);
      assert.match(lines(strip(first.lastFrame()))[0]!, /clair · Français/);
      first.unmount();

      assert.ok(existsSync(file));
      assert.deepEqual(loadSettings(file), { ...DEFAULTS, theme: 'light', language: 'fr' });
      const second = launch();
      assert.match(lines(strip(second.lastFrame()))[0]!, /Apparence +clair · Français/);
      second.unmount();
    } finally {
      done();
    }
  });

  it('a folded pane stays folded at the next launch', async () => {
    const { dir, done } = tempDir();
    try {
      const file = settingsFile(dir);
      const first = render(<App env={ENV} settingsPath={file} initialSettings={loadSettings(file)} size={{ columns: 80, rows: 24 }} />);
      await press(first.stdin, KEY.ctrlB);
      first.unmount();
      assert.equal(loadSettings(file).pane, false);
      const second = render(<App env={ENV} settingsPath={file} initialSettings={loadSettings(file)} size={{ columns: 80, rows: 24 }} />);
      assert.doesNotMatch(strip(second.lastFrame()), /Pages/);
      second.unmount();
    } finally {
      done();
    }
  });

  it('that cannot be written is said in a notification, and still applies', async () => {
    const failing = () => {
      throw new Error('read-only folder');
    };
    const view = render(
      <App env={ENV} settingsPath="x" initialSettings={{ ...DEFAULTS }} size={{ columns: 80, rows: 24 }} initialPage="appearance" save={failing} />,
    );
    await press(view.stdin, KEY.tab, KEY.right);
    const frame = strip(view.lastFrame());
    assert.match(frame, /The settings could not be saved: read-only folder/);
    assert.match(frame, /\(•\) Dark/);
  });
});
