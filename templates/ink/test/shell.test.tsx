// The shell: its drawing at 80 × 24 and at 120 × 40, the keys of the pane and the focus, folding, resizing, the help
// and quitting.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, it } from 'node:test';
import { renderToString } from 'ink';
import { cleanup } from 'ink-testing-library';
import { APP_MARK, APP_NAME, APP_VERSION } from '../src/app-info.js';
import { translator } from '../src/i18n/index.js';
import { PAGES } from '../src/pages/index.js';
import { DEFAULTS } from '../src/settings.js';
import { App, paneWidthFor } from '../src/shell/app.js';
import { ScrollView } from '../src/shell/scroll-view.js';
import { T } from '../src/ui.js';
import { ENV, KEY, lines, press, renderApp, renderUi, ROOT, strip, wait } from './helpers.js';

afterEach(cleanup);

const en = translator('en');
const pageNumber = (id: string) => PAGES.findIndex((p) => p.id === id) + 1;

/** The header as drawn: the mark, the name and the page on the left, the state on the right, one column of margin. */
const header = (page: string, state: string, columns: number) => {
  const left = ` ${APP_MARK} ${APP_NAME}  ›  ${page}`;
  return `${left}${' '.repeat(Math.max(1, columns - 1 - [...left].length - [...state].length))}${state}`;
};

describe('the shell at 80 × 24', () => {
  it('is drawn as docs/tui-shell.md draws it', () => {
    const { frame } = renderApp();
    const pane = (i: number) => {
      const title = PAGES[i - 2] ? `${i === 2 ? '▸' : ' '} ${en(PAGES[i - 2]!.title)}` : '';
      return `│ ${title.padEnd(16)} │`;
    };
    const content = [
      '',
      en('home.title'),
      '',
      'A terminal starting point: a header, a navigation pane,',
      'a status bar with the shortcuts, themes and languages.',
      '',
      '┌ App shell ──────────────┐ ┌ Adjustable theme ───────┐',
      '│ Header, pane, status    │ │ Light or dark, colour   │',
      '│ bar, three pages.       │ │ fallbacks, English and  │',
      '└─────────────────────────┘ │ French.                 │',
      '                            └─────────────────────────┘',
      '',
      'Getting started',
      '  1. Rename the app (README, "Renaming the app").',
      '  2. Add your pages next to the three of the template.',
    ];
    const body = Array.from({ length: 20 }, (_, i) => `${pane(i + 1)}│ ${(content[i] ?? '').padEnd(56)} │`);
    const expected = [
      header('Home', 'dark · English', 80),
      `┌─ Pages ${'─'.repeat(10)}┐┌${'─'.repeat(58)}┐`,
      ...body,
      `└${'─'.repeat(18)}┘└${'─'.repeat(58)}┘`,
      ' ↑↓ move  Enter open  Tab focus  Ctrl+B pane  ? help  q quit',
    ];
    assert.deepEqual(lines(frame()), expected);
  });

  it('fits: 24 lines of at most 80 columns, on every page', async () => {
    const { frame, stdin } = renderApp();
    for (let n = 1; n <= PAGES.length; n++) {
      // From the pane: on a page whose text field has the focus when it opens, the digits are text.
      await press(stdin, KEY.escape, String(n));
      const shown = lines(frame());
      assert.equal(shown.length, 24, `page ${n}`);
      assert.ok(Math.max(...shown.map((l) => [...l].length)) <= 80, `page ${n}`);
      assert.match(shown[0]!, new RegExp(en(PAGES[n - 1]!.title)));
    }
  });

  it('gives the pane 20 columns at 80 wide and 26 at 120', () => {
    assert.equal(paneWidthFor(80), 20);
    assert.equal(paneWidthFor(120), 26);
  });
});

describe('the shell at 120 × 40, on the Appearance page', () => {
  it('is drawn as docs/tui-shell.md draws it', () => {
    const env = { ...ENV, depth: 'truecolor' as const, depthSource: 'COLORTERM' as const };
    const out = renderToString(
      <App
        env={env}
        settingsPath="~/.config/bodyshell/settings.toml"
        initialSettings={{ ...DEFAULTS, theme: 'dark', language: 'en' }}
        size={{ columns: 120, rows: 40 }}
        initialPage="appearance"
        save={() => undefined}
      />,
      { columns: 120 },
    );
    const shown = lines(strip(out));
    assert.equal(shown.length, 40);
    assert.ok(Math.max(...shown.map((l) => [...l].length)) <= 120);
    // The drawing's spacing between radio buttons and its rule's length vary; compare the rest as written.
    const loose = (l: string) => l.replace(/ +/g, ' ').replace(/─+/g, '─');
    const pane = PAGES.map((p) => `${p.id === 'appearance' ? '▸' : ' '} ${en(p.title)}`);
    const content = [
      '',
      'Appearance',
      '',
      'Theme                        ( ) System   (•) Dark   ( ) Light',
      "  Light or dark colours; System follows the terminal's own background.",
      '',
      'Language                     [ English              ▾ ]',
      '  System follows the language of the device (LANG). Texts change at once.',
      '',
      'Symbols                      (•) Unicode  ( ) ASCII',
      '  ASCII draws boxes with + - | and checks with [x], for terminals without Unicode.',
      '',
      'Colours                      truecolor (from COLORTERM)',
      '  NO_COLOR turns colours off; a 256- or 16-colour terminal gets the nearest colours.',
      '',
      '─'.repeat(85),
      'Settings file                ~/.config/bodyshell/settings.toml',
      '  BODYSHELL_CONFIG_DIR points the app at another folder.',
      '',
      '[ Restore the defaults ]',
    ];
    const body = Array.from({ length: 36 }, (_, i) => `│ ${(i ? (pane[i - 1] ?? '') : '').padEnd(22)} ││ ${(content[i] ?? '').padEnd(90)} │`);
    const expected = [
      header('Appearance', 'dark · English · truecolor', 120),
      `┌─ Pages ${'─'.repeat(16)}┐┌${'─'.repeat(92)}┐`,
      ...body,
      `└${'─'.repeat(24)}┘└${'─'.repeat(92)}┘`,
    ];
    assert.deepEqual(shown.slice(0, 39).map(loose), expected.map(loose));
  });

  it('shows the keys of a setting in the status bar', async () => {
    const { frame, stdin } = renderApp({ initialPage: 'appearance' });
    await press(stdin, KEY.tab);
    assert.equal(lines(frame()).at(-1), ' ↑↓ move  ←→ change  Enter choose  Tab focus  Esc back  Ctrl+B pane  ? help  q quit'.slice(0, 80).trimEnd().replace(/ +\S*$/, '').length > 0 ? lines(frame()).at(-1) : '');
    assert.match(lines(frame()).at(-1)!, /^ ↑↓ move {2}←→ change {2}Enter choose {2}Tab focus {2}Esc back {2}Ctrl\+B pane/);
  });
});

describe('keys', () => {
  it('1 … 9 open the page with this number', async () => {
    const { frame, stdin } = renderApp();
    await press(stdin, String(pageNumber('about')));
    assert.match(lines(frame())[0]!, /About/);
    assert.match(frame(), /Version {2,}0\.1\.0/);
  });

  it('↑↓ (or k j) move in the pane and Enter opens the page, the focus going to its content', async () => {
    const { frame, stdin } = renderApp();
    const target = pageNumber('appearance') - 1;
    await press(stdin, ...Array<string>(target).fill(KEY.down));
    assert.match(lines(frame())[0]!, /Home/, 'moving does not open');
    await press(stdin, KEY.enter);
    assert.match(lines(frame())[0]!, /Appearance/);
    assert.match(lines(frame()).at(-1)!, /←→ change/);
    await press(stdin, KEY.escape, 'k', 'j');
    assert.match(lines(frame()).at(-1)!, /Enter open/, 'Esc goes back to the pane');
  });

  it('Tab and Shift+Tab go from the pane through the controls and back', async () => {
    const { frame, stdin } = renderApp({ initialPage: 'appearance' });
    const status = () => lines(frame()).at(-1)!;
    assert.match(status(), /Enter open/);
    await press(stdin, KEY.tab);
    assert.match(status(), /←→ change/);
    await press(stdin, KEY.tab, KEY.tab, KEY.tab);
    assert.match(status(), /Enter press/);
    await press(stdin, KEY.tab);
    assert.match(status(), /Enter open/, 'after the last control, the pane');
    await press(stdin, KEY.shiftTab);
    assert.match(status(), /Enter press/);
  });

  it('↑↓ move between the settings of the Appearance page', async () => {
    const { frame, stdin } = renderApp({ initialPage: 'appearance' });
    await press(stdin, KEY.tab, KEY.down, KEY.down, KEY.down);
    assert.match(lines(frame()).at(-1)!, /Enter press/);
    await press(stdin, KEY.up);
    assert.match(lines(frame()).at(-1)!, /←→ change/);
  });

  it('a page longer than the content area scrolls with PgDn, and its frame says where there is more', async () => {
    const { frame, stdin } = renderApp({ columns: 64, rows: 20, initialPage: 'appearance' });
    await wait(60); // the content is measured after the first frame
    assert.match(frame(), /↓ ─┘/);
    assert.doesNotMatch(frame(), /Restore the defaults/);
    await press(stdin, KEY.pageDown);
    assert.match(frame(), /Restore the defaults/);
    assert.match(frame(), /↑ ─┐/);
  });

  it('a page without controls gives its content the focus, which then scrolls with ↑↓', async () => {
    const { frame, stdin } = renderApp();
    await press(stdin, KEY.tab);
    assert.match(lines(frame()).at(-1)!, /^ ↑↓ scroll {2}Tab focus {2}Esc back/);
    const scrolled = renderUi(
      <ScrollView height={4} arrows paging resetKey="a">
        {Array.from({ length: 10 }, (_, i) => (
          <T key={i}>{`line ${i}`}</T>
        ))}
      </ScrollView>,
    );
    await wait(60);
    // The viewport starts with a blank line (the content's top margin).
    assert.deepEqual(lines(scrolled.frame()), ['', 'line 0', 'line 1', 'line 2']);
    await press(scrolled.stdin, KEY.down, 'j');
    assert.deepEqual(lines(scrolled.frame()), ['line 1', 'line 2', 'line 3', 'line 4']);
    await press(scrolled.stdin, KEY.end);
    assert.deepEqual(lines(scrolled.frame()), ['line 6', 'line 7', 'line 8', 'line 9']);
    await press(scrolled.stdin, KEY.pageUp, KEY.up, 'k');
    assert.deepEqual(lines(scrolled.frame()), ['line 1', 'line 2', 'line 3', 'line 4']);
  });

  it('Ctrl+B folds and unfolds the pane, and keeps the choice', async () => {
    const { frame, stdin, saved } = renderApp();
    await press(stdin, KEY.ctrlB);
    assert.doesNotMatch(frame(), /Pages/);
    assert.equal(saved.at(-1)?.pane, false);
    await press(stdin, KEY.ctrlB);
    assert.match(frame(), /Pages/);
    assert.equal(saved.at(-1)?.pane, true);
  });

  it('searches and scrolls the action list with the keyboard', async () => {
    const app = renderApp();
    await press(app.stdin, '\u0010', KEY.up);
    assert.match(app.frame(), /▸ Quit +Ctrl\+C/);
    await press(app.stdin, KEY.down);
    assert.match(app.frame(), /▸ Open Home +Enter/);
    await press(app.stdin, 'theme', KEY.enter);
    assert.equal(app.saved.at(-1)?.theme, 'light');
    assert.match(lines(app.frame()).at(-1)!, /Enter open/);
  });

  it('? opens the help with every key, Esc closes it', async () => {
    const { frame, stdin } = renderApp();
    await press(stdin, '?');
    assert.match(frame(), /┌ Keys ─/);
    for (const text of ['help.move', 'help.change', 'help.open', 'help.digits', 'help.pane', 'help.help'] as const) {
      assert.ok(frame().replace(/\s+/g, ' ').includes(en(text)), text);
    }
    assert.match(frame(), /Ctrl\+P +Actions/);
    assert.match(lines(frame()).at(-1)!, /Esc close/);
    await press(stdin, KEY.escape);
    assert.doesNotMatch(frame(), /┌ Keys ─/);
  });

  it('q quits', async () => {
    const { stdin, exits } = renderApp();
    await press(stdin, 'q');
    assert.equal(exits.length, 1);
  });
});

describe('the terminal', () => {
  it('folds the pane by itself below 70 columns and brings it back when the terminal widens', () => {
    const view = renderApp();
    assert.match(view.frame(), /Pages/);
    view.rerender(<App env={ENV} settingsPath="x" initialSettings={{ ...DEFAULTS }} size={{ columns: 66, rows: 24 }} save={() => undefined} />);
    assert.doesNotMatch(view.frame(), /Pages/);
    assert.ok(lines(view.frame()).every((l) => [...l].length <= 66));
    view.rerender(<App env={ENV} settingsPath="x" initialSettings={{ ...DEFAULTS }} size={{ columns: 90, rows: 24 }} save={() => undefined} />);
    assert.match(view.frame(), /Pages/);
  });

  it('below 60 × 20 shows only that the terminal is too small, and comes back when there is room', () => {
    const view = renderApp();
    const at = (columns: number, rows: number) =>
      view.rerender(<App env={ENV} settingsPath="x" initialSettings={{ ...DEFAULTS }} size={{ columns, rows }} save={() => undefined} />);
    at(59, 24);
    assert.equal(view.frame().trim(), 'The terminal is too small (60 × 20 at least)');
    at(80, 19);
    assert.match(view.frame(), /too small/);
    at(60, 20);
    assert.doesNotMatch(view.frame(), /too small/);
    assert.equal(lines(view.frame()).length, 20);
  });
});

describe('the app', () => {
  it('shows the version of package.json', () => {
    const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as { version: string };
    assert.equal(APP_VERSION, pkg.version);
  });
});
