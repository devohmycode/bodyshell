// The shell: its drawing at 80 × 24 and at 120 × 40, the keys of the pane and the focus, the mouse, folding,
// resizing, the help and quitting.

import { afterEach, describe, expect, test } from 'bun:test';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { APP_MARK, APP_NAME, APP_VERSION } from '../src/app-info.ts';
import { translator } from '../src/i18n/index.ts';
import { PAGES } from '../src/pages/index.ts';
import { settingsFile } from '../src/settings.ts';
import { paneWidthFor } from '../src/shell/app.tsx';
import { ScrollView, type ScrollHandle } from '../src/shell/scroll-view.tsx';
import { T } from '../src/ui.tsx';
import { cleanup, ENV, KEY, renderApp, renderUi, ROOT, tempDir } from './helpers.tsx';

afterEach(cleanup);

const en = translator('en');
const pageNumber = (id: string) => PAGES.findIndex((p) => p.id === id) + 1;

/** The header as drawn: the mark, the name and the page on the left, the state on the right, one column of margin. */
const header = (page: string, state: string, columns: number) => {
  const left = ` ${APP_MARK} ${APP_NAME}  ›  ${page}`;
  return `${left}${' '.repeat(Math.max(1, columns - 1 - [...left].length - [...state].length))}${state}`;
};

/** Whether the shell is whole on a screen: header, both frames up to their corners, status bar, nothing cut. */
function expectWhole(lines: string[], columns: number, rows: number, pane = true): void {
  expect(lines.length).toBe(rows);
  expect(Math.max(...lines.map((l) => [...l].length))).toBeLessThanOrEqual(columns);
  expect(lines[0]).toStartWith(` ${APP_MARK} ${APP_NAME}`);
  expect(lines[1]).toStartWith(pane ? '┌─ Pages ─' : '┌─');
  expect([...lines[1]!].length).toBe(columns);
  for (const line of lines.slice(1, rows - 1)) expect(line).toMatch(/[┐│┘]$/);
  // The content's frame may end with the mark that says there is more below.
  expect(lines[rows - 2]).toMatch(/^└[─┘└]+( ↓ ─)?┘$/);
  expect([...lines[rows - 2]!].length).toBe(columns);
  expect(lines[rows - 1]).toMatch(/^ \S/);
}

describe('the shell at 80 × 24', () => {
  test('is drawn as docs/tui-shell.md draws it', async () => {
    const app = await renderApp();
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
    expect(app.lines()).toEqual(expected);
  });

  test('fits: every page whole in 24 lines of 80 columns, and still at 60 × 20', async () => {
    for (const [columns, rows] of [
      [80, 24],
      [60, 20],
    ] as const) {
      // Each page as it opens at launch: with the pane folded, Esc cannot lead from a text field that has the focus
      // back to the pane, and the digits are text there.
      for (const page of PAGES) {
        const app = await renderApp({ columns, rows, settings: { pane: columns >= 70 }, initialPage: page.id });
        expectWhole(app.lines(), columns, rows, columns >= 70);
        expect(app.lines()[0]).toContain(en(page.title));
        await cleanup();
      }
    }
  });

  test('gives the pane 20 columns at 80 wide and 26 at 120', () => {
    expect(paneWidthFor(80)).toBe(20);
    expect(paneWidthFor(120)).toBe(26);
  });
});

describe('the shell at 120 × 40, on the Appearance page', () => {
  test('is drawn as docs/tui-shell.md draws it', async () => {
    const app = await renderApp({
      columns: 120,
      rows: 40,
      initialPage: 'appearance',
      env: { ...ENV, depth: 'truecolor', depthSource: 'COLORTERM' },
      settings: { theme: 'dark', language: 'en' },
    });
    const shown = app.lines();
    expectWhole(shown, 120, 40);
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
      ' ↑↓ move  Enter open  Tab focus  Ctrl+B pane  ? help  q quit',
    ];
    expect(shown.map(loose)).toEqual(expected.map(loose));
    // The lines the drawing and the app space the same way are the same to the column.
    for (const row of [3, 5, 6, 8, 9, 14, 15, 18, 19, 21]) expect(shown[row]).toBe(expected[row]!);
  });

  test('shows the keys of a setting in the status bar, as the drawing does', async () => {
    const app = await renderApp({ columns: 120, rows: 40, initialPage: 'appearance' });
    await app.press(KEY.tab);
    expect(app.lines().at(-1)).toBe(' ↑↓ move  ←→ change  Enter choose  Tab focus  Esc back  Ctrl+B pane  ? help  q quit');
  });
});

describe('keys', () => {
  test('1 … 9 open the page with this number', async () => {
    const app = await renderApp();
    await app.press(String(pageNumber('about')));
    expect(app.lines()[0]).toContain('About');
    expect(app.frame()).toMatch(/Version {2,}0\.1\.0/);
  });

  test('↑↓ (or k j) move in the pane and Enter opens the page, the focus going to its content', async () => {
    const app = await renderApp();
    const target = pageNumber('appearance') - 1;
    await app.press(...Array<string>(target).fill(KEY.down));
    expect(app.lines()[0]).toContain('Home');
    await app.press(KEY.enter);
    expect(app.lines()[0]).toContain('Appearance');
    expect(app.lines().at(-1)).toContain('←→ change');
    await app.press(KEY.escape);
    expect(app.lines().at(-1)).toContain('Enter open');
    await app.press('k', 'k', 'k', 'k', 'j', KEY.enter);
    expect(app.lines()[0]).toContain(en(PAGES[1]!.title));
  });

  test('Tab and Shift+Tab go from the pane through the controls and back', async () => {
    const app = await renderApp({ initialPage: 'appearance' });
    const status = () => app.lines().at(-1)!;
    expect(status()).toContain('Enter open');
    await app.press(KEY.tab);
    expect(status()).toContain('←→ change');
    await app.press(KEY.tab, KEY.tab, KEY.tab);
    expect(status()).toContain('Enter press');
    await app.press(KEY.tab);
    expect(status()).toContain('Enter open');
    await app.press(KEY.shiftTab);
    expect(status()).toContain('Enter press');
  });

  test('↑↓ move between the settings of the Appearance page', async () => {
    const app = await renderApp({ initialPage: 'appearance' });
    await app.press(KEY.tab, KEY.down, KEY.down, KEY.down);
    expect(app.lines().at(-1)).toContain('Enter press');
    await app.press(KEY.up);
    expect(app.lines().at(-1)).toContain('←→ change');
  });

  test('a page longer than the content area scrolls with PgDn, and its frame says where there is more', async () => {
    const app = await renderApp({ columns: 64, rows: 20, initialPage: 'appearance' });
    expect(app.frame()).toMatch(/↓ ─┘/);
    expect(app.frame()).not.toContain('Restore the defaults');
    await app.press(KEY.tab, KEY.pageDown);
    expect(app.frame()).toContain('Restore the defaults');
    expect(app.frame()).toMatch(/↑ ─┐/);
    await app.press(KEY.pageUp);
    expect(app.frame()).not.toMatch(/↑ ─┐/);
  });

  test('the content follows the focus: a control out of view scrolls into it', async () => {
    const app = await renderApp({ columns: 64, rows: 20, initialPage: 'appearance' });
    expect(app.frame()).not.toContain('Restore the defaults');
    await app.press(KEY.shiftTab);
    expect(app.lines().at(-1)).toContain('Enter press');
    expect(app.frame()).toContain('[ Restore the defaults ]');
  });

  test('a page without controls gives its content the focus, which then scrolls with ↑↓', async () => {
    const app = await renderApp();
    await app.press(KEY.tab);
    expect(app.lines().at(-1)).toMatch(/^ ↑↓ scroll {2}Tab focus {2}Esc back/);

    const handle: { current: ScrollHandle | null } = { current: null };
    const view = await renderUi(
      <box width={20} flexDirection="column">
        <ScrollView ref={handle} height={4} resetKey="a">
          {Array.from({ length: 10 }, (_, i) => (
            <T key={i}>{`line ${i}`}</T>
          ))}
        </ScrollView>
      </box>,
    );
    // The view starts with a blank line (the content's top margin).
    expect(view.screen().split('\n').slice(0, 4).map((l) => l.trimEnd())).toEqual(['', 'line 0', 'line 1', 'line 2']);
    await view.run(() => handle.current?.by(2));
    expect(view.lines()).toEqual(['line 1', 'line 2', 'line 3', 'line 4']);
    await view.run(() => handle.current?.to('bottom'));
    expect(view.lines()).toEqual(['line 6', 'line 7', 'line 8', 'line 9']);
    await view.run(() => handle.current?.page(-1));
    expect(view.lines()).toEqual(['line 3', 'line 4', 'line 5', 'line 6']);
    await view.run(() => handle.current?.to('top'));
    expect(view.lines()).toEqual(['', 'line 0', 'line 1', 'line 2']);
  });

  test('Ctrl+B folds and unfolds the pane, and keeps the choice', async () => {
    const app = await renderApp();
    await app.press(KEY.ctrlB);
    expect(app.frame()).not.toContain('Pages');
    expect(app.saved.at(-1)?.pane).toBe(false);
    expectWhole(app.lines(), 80, 24, false);
    await app.press(KEY.ctrlB);
    expect(app.frame()).toContain('Pages');
    expect(app.saved.at(-1)?.pane).toBe(true);
  });

  test('? opens the help with every key, Esc closes it', async () => {
    const app = await renderApp();
    await app.press('?');
    expect(app.frame()).toContain('┌ Keys ─');
    // The dialog's own text: what stands between its two sides, line after line.
    const left = app.lines().find((l) => l.includes('┌ Keys ─'))!.indexOf('┌ Keys ─');
    const text = app
      .lines()
      .map((l) => l.slice(left + 1, left + 71))
      .join(' ')
      .replace(/\s+/g, ' ');
    for (const key of ['help.move', 'help.change', 'help.open', 'help.focus', 'help.digits', 'help.scroll', 'help.pane', 'help.back', 'help.help', 'help.quit', 'help.mouse'] as const) {
      expect(text).toContain(en(key));
    }
    expect(app.lines().at(-1)).toBe(' Esc close');
    await app.press('1');
    expect(app.frame()).toContain('┌ Keys ─');
    await app.press(KEY.escape);
    expect(app.frame()).not.toContain('┌ Keys ─');
  });

  test('on a screen too short for it, the help scrolls with ↑↓ and with the wheel', async () => {
    const app = await renderApp({ columns: 60, rows: 20, settings: { pane: false } });
    await app.press('?');
    // The dialog is whole on the screen, from its title to its bottom border, which says there is more below.
    expect(app.lines()[1]).toContain('┌ Keys ─');
    expect(app.lines()[18]).toMatch(/└─+ ↓ ─┘/);
    expect(app.frame()).not.toContain(en('help.mouse').slice(0, 20));
    expect(app.lines().at(-1)).toBe(' ↑↓ scroll  Esc close');
    await app.press(KEY.down, KEY.pageDown);
    expect(app.lines()[1]).toMatch(/┌ Keys ─+ ↑ ─┐/);
    await app.press(KEY.end);
    expect(app.frame()).toContain(en('help.mouse').slice(0, 20));
    expect(app.lines()[18]).toMatch(/└─+┘/);
    await app.wheel(30, 10, 'up');
    expect(app.lines()[18]).toMatch(/└─+ ↓ ─┘/);
    await app.press(KEY.escape);
    expect(app.frame()).not.toContain('┌ Keys ─');
    expect(app.lines().at(-1)).toContain('↑↓ scroll');
    expect(app.lines().at(-1)).not.toContain('Esc close');
  });

  test('q quits, and Ctrl+C closes the renderer, which gives the terminal back', async () => {
    const app = await renderApp({ renderer: { exitOnCtrlC: true } });
    await app.press('q');
    expect(app.exits.length).toBe(1);
    expect(app.setup.renderer.isDestroyed).toBe(false);
    await app.run(() => {
      app.setup.renderer.stdin.emit('data', Buffer.from(KEY.ctrlC));
      return new Promise<void>((resolve) => process.nextTick(resolve));
    });
    expect(app.setup.renderer.isDestroyed).toBe(true);
  });
});

describe('the mouse', () => {
  test('a click on a page of the pane opens it, and gives the pane the focus', async () => {
    const app = await renderApp();
    await app.press(KEY.tab);
    expect(app.lines().at(-1)).toContain('↑↓ scroll');
    const row = app.lines().findIndex((l) => l.includes(en('page.about')));
    await app.click(4, row);
    expect(app.lines()[0]).toContain('About');
    expect(app.lines()[row]).toContain('▸ About');
    expect(app.lines().at(-1)).toContain('Enter open');
  });

  test('a click on a control gives it the focus and works it', async () => {
    const app = await renderApp({ initialPage: 'appearance' });
    const row = app.lines().findIndex((l) => l.includes('( ) Dark'));
    await app.click(app.lines()[row]!.indexOf('( ) Dark') + 1, row);
    expect(app.frame()).toContain('(•) Dark');
    expect(app.saved.at(-1)?.theme).toBe('dark');
    expect(app.lines().at(-1)).toContain('←→ change');
  });

  test('the wheel scrolls the content', async () => {
    const app = await renderApp({ columns: 64, rows: 20, initialPage: 'appearance' });
    expect(app.frame()).toContain('Appearance\n'.trim());
    const before = app.lines()[3];
    await app.wheel(30, 10, 'down');
    expect(app.lines()[3]).not.toBe(before);
    expect(app.frame()).toMatch(/↑ ─┐/);
    await app.wheel(30, 10, 'up');
    expect(app.lines()[3]).toBe(before);
  });
});

describe('the terminal', () => {
  test('folds the pane by itself below 70 columns and brings it back when the terminal widens', async () => {
    const app = await renderApp();
    expect(app.frame()).toContain('Pages');
    await app.resize(66, 24);
    expect(app.frame()).not.toContain('Pages');
    expectWhole(app.lines(), 66, 24, false);
    await app.resize(90, 24);
    expect(app.frame()).toContain('Pages');
    expectWhole(app.lines(), 90, 24);
  });

  test('below 60 × 20 shows only that the terminal is too small, and comes back when there is room', async () => {
    const app = await renderApp();
    await app.resize(59, 24);
    expect(app.frame().trim()).toBe('The terminal is too small (60 × 20 at least)');
    await app.resize(80, 19);
    expect(app.frame().trim()).toBe('The terminal is too small (60 × 20 at least)');
    await app.resize(60, 20);
    expect(app.frame()).not.toContain('too small');
    expectWhole(app.lines(), 60, 20, false);
  });
});

describe('the app', () => {
  test('shows the version of package.json', () => {
    const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as { version: string };
    expect(APP_VERSION).toBe(pkg.version);
  });

  // This one starts the app for real, as a process without a terminal: it gets the time a busy machine may need.
  test(
    'says that it needs an interactive terminal when it has none, and stops',
    () => {
      const { dir, done } = tempDir();
      try {
        writeFileSync(settingsFile(dir), 'language = "en"\n');
        const run = Bun.spawnSync([process.execPath, join(ROOT, 'src', 'main.tsx')], {
          cwd: ROOT,
          env: { ...process.env, BODYSHELL_CONFIG_DIR: dir },
          stdin: 'ignore',
          stdout: 'pipe',
          stderr: 'pipe',
        });
        expect(run.exitCode).toBe(1);
        expect(run.stderr.toString().trim()).toBe(`${APP_NAME} needs an interactive terminal.`);
        expect(run.stdout.toString()).toBe('');
      } finally {
        done();
      }
    },
    120_000,
  );
});
